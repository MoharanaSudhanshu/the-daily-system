const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const ROOT_FOLDER_NAME = 'The Daily System Photos';

export interface DriveFolder {
  id: string;
  name: string;
  createdTime?: string;
}

export interface DrivePhoto {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webContentLink?: string;
  webViewLink?: string;
  createdTime?: string;
}

interface DriveListResponse<T> {
  files?: T[];
  nextPageToken?: string;
}

interface GoogleErrorResponse {
  error?: {
    code?: number;
    message?: string;
  };
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function parseDriveError(res: Response): Promise<string> {
  if (res.status === 401) {
    return 'Google Drive session expired. Please reconnect.';
  }
  const raw = await res.text().catch(() => '');
  if (!raw) return `Drive API error (${res.status})`;

  try {
    const parsed = JSON.parse(raw) as GoogleErrorResponse;
    if (parsed.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Fall back to raw text when not JSON
  }
  return `Drive API error (${res.status}): ${raw}`;
}

async function driveFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function requestDriveToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services script failed to load.'));
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error || 'Failed to obtain access token.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google sign-in popup was closed or blocked.'));
      },
    });

    tokenClient.requestAccessToken({ prompt: '' });
  });
}

export async function getOrCreateRootFolder(token: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${escapeDriveQuery(ROOT_FOLDER_NAME)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const data = await driveFetch<DriveListResponse<DriveFolder>>(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name)&pageSize=10`,
    token
  );

  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }

  const created = await driveFetch<DriveFolder>(`${DRIVE_API}/files`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: ROOT_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  return created.id;
}

export async function listFolders(token: string, parentId: string): Promise<DriveFolder[]> {
  const q = encodeURIComponent(
    `'${escapeDriveQuery(parentId)}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const allFolders: DriveFolder[] = [];
  let pageToken: string | undefined;

  do {
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const data = await driveFetch<DriveListResponse<DriveFolder>>(
      `${DRIVE_API}/files?q=${q}&fields=nextPageToken,files(id,name,createdTime)&orderBy=createdTime desc&pageSize=100${tokenParam}`,
      token
    );
    if (data.files) allFolders.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken && allFolders.length < 500);

  return allFolders;
}

export async function createFolder(
  token: string,
  name: string,
  parentId: string
): Promise<DriveFolder> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Folder name cannot be empty.');
  }

  return driveFetch<DriveFolder>(`${DRIVE_API}/files?fields=id,name,createdTime`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: cleanName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });
}

export async function listPhotos(token: string, folderId: string): Promise<DrivePhoto[]> {
  const q = encodeURIComponent(
    `'${escapeDriveQuery(folderId)}' in parents and mimeType contains 'image/' and trashed = false`
  );
  const allPhotos: DrivePhoto[] = [];
  let pageToken: string | undefined;

  do {
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const data = await driveFetch<DriveListResponse<DrivePhoto>>(
      `${DRIVE_API}/files?q=${q}&fields=nextPageToken,files(id,name,mimeType,thumbnailLink,webContentLink,webViewLink,createdTime)&orderBy=createdTime desc&pageSize=100${tokenParam}`,
      token
    );
    if (data.files) allPhotos.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken && allPhotos.length < 1000);

  return allPhotos;
}

export async function uploadPhoto(
  token: string,
  file: File,
  folderId: string
): Promise<DrivePhoto> {
  const metadata = {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    parents: [folderId],
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  return driveFetch<DrivePhoto>(
    `${UPLOAD_API}/files?uploadType=multipart&fields=id,name,mimeType,thumbnailLink,webContentLink,webViewLink,createdTime`,
    token,
    {
      method: 'POST',
      body: form,
    }
  );
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  await driveFetch<void>(`${DRIVE_API}/files/${encodeURIComponent(fileId)}`, token, {
    method: 'DELETE',
  });
}

export async function fetchPhotoBlobUrl(
  token: string,
  fileId: string,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch(
    `${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}