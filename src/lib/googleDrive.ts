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

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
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
    });

    tokenClient.requestAccessToken({ prompt: '' });
  });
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
    const errText = await res.text();
    throw new Error(`Drive API error (${res.status}): ${errText}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function getOrCreateRootFolder(token: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${ROOT_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const data = await driveFetch<{ files: DriveFolder[] }>(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name)`,
    token
  );

  if (data.files.length > 0) return data.files[0].id;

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
    `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const data = await driveFetch<{ files: DriveFolder[] }>(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name,createdTime)&orderBy=createdTime desc`,
    token
  );
  return data.files;
}

export async function createFolder(
  token: string,
  name: string,
  parentId: string
): Promise<DriveFolder> {
  return driveFetch<DriveFolder>(`${DRIVE_API}/files`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });
}

export async function listPhotos(token: string, folderId: string): Promise<DrivePhoto[]> {
  const q = encodeURIComponent(
    `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`
  );
  const data = await driveFetch<{ files: DrivePhoto[] }>(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name,mimeType,thumbnailLink,webContentLink,webViewLink,createdTime)&orderBy=createdTime desc&pageSize=100`,
    token
  );
  return data.files;
}

export async function uploadPhoto(
  token: string,
  file: File,
  folderId: string
): Promise<DrivePhoto> {
  const metadata = {
    name: file.name,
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
  await driveFetch<void>(`${DRIVE_API}/files/${fileId}`, token, {
    method: 'DELETE',
  });
}

export async function fetchPhotoBlobUrl(token: string, fileId: string): Promise<string> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to load full image');
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}