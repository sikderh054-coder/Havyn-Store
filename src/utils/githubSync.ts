import { HavynApp } from '../types/havyn';

export interface GithubSyncConfig {
  owner: string;
  repo: string;
  path: string;
  branch: string;
  token: string;
}

export const GITHUB_SYNC_STORAGE_KEY = 'havyn_github_sync_v1';

export const DEFAULT_GITHUB_SYNC_CONFIG: GithubSyncConfig = {
  owner: 'sikderh054-coder',
  repo: 'Havyn-Store',
  path: 'public/apps.json',
  branch: 'main',
  token: '',
};

export function loadGithubSyncConfig(): GithubSyncConfig {
  try {
    const raw = window.localStorage.getItem(GITHUB_SYNC_STORAGE_KEY);
    if (!raw) return DEFAULT_GITHUB_SYNC_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GithubSyncConfig>;
    return {
      owner: (parsed.owner || DEFAULT_GITHUB_SYNC_CONFIG.owner).trim(),
      repo: (parsed.repo || DEFAULT_GITHUB_SYNC_CONFIG.repo).trim(),
      path: (parsed.path || DEFAULT_GITHUB_SYNC_CONFIG.path).trim(),
      branch: (parsed.branch || DEFAULT_GITHUB_SYNC_CONFIG.branch).trim(),
      token: typeof parsed.token === 'string' ? parsed.token.trim() : '',
    };
  } catch {
    return DEFAULT_GITHUB_SYNC_CONFIG;
  }
}

export function saveGithubSyncConfig(config: GithubSyncConfig): void {
  try {
    window.localStorage.setItem(
      GITHUB_SYNC_STORAGE_KEY,
      JSON.stringify({
        owner: config.owner.trim(),
        repo: config.repo.trim(),
        path: config.path.trim(),
        branch: config.branch.trim(),
        token: config.token.trim(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearGithubSyncToken(): GithubSyncConfig {
  const current = loadGithubSyncConfig();
  const next = { ...current, token: '' };
  saveGithubSyncConfig(next);
  return next;
}

function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeUtf8FromBase64(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export async function publishJsonFileToGithub(
  config: GithubSyncConfig,
  filePath: string,
  formattedJson: string,
  commitMessage: string
): Promise<{ commitUrl?: string }> {
  const owner = config.owner.trim();
  const repo = config.repo.trim();
  const path = filePath.trim().replace(/^\/+/, '');
  const branch = config.branch.trim() || 'main';
  const token = config.token.trim();

  if (!token) {
    throw new Error('GitHub Personal Access Token is required in Sync Settings.');
  }
  if (!owner || !repo || !path) {
    throw new Error('Repo Owner, Repo Name, and File Path are all required.');
  }

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  // Step 1: Fetch existing file SHA (required by GitHub Contents API for updates)
  let existingSha: string | undefined;
  const getRes = await fetch(`${endpoint}?ref=${encodeURIComponent(branch)}`, {
    method: 'GET',
    headers,
    cache: 'no-store',
  });

  if (getRes.ok) {
    const fileData = (await getRes.json()) as { sha?: string };
    existingSha = fileData.sha;
  } else if (getRes.status === 401) {
    throw new Error('Invalid or expired GitHub token (401 Unauthorized).');
  } else if (getRes.status === 403) {
    throw new Error('Token lacks repository write permission (403 Forbidden).');
  } else if (getRes.status !== 404) {
    let detail = '';
    try {
      const errBody = (await getRes.json()) as { message?: string };
      detail = errBody.message ? `: ${errBody.message}` : '';
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(`Failed to fetch existing file SHA (${getRes.status})${detail}`);
  }

  // Step 2: Commit updated JSON via PUT
  const payload: Record<string, unknown> = {
    message: commitMessage,
    content: encodeUtf8ToBase64(formattedJson),
    branch,
  };
  if (existingSha) {
    payload.sha = existingSha;
  }

  const putRes = await fetch(endpoint, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });

  if (!putRes.ok) {
    let message = `GitHub API error (${putRes.status})`;
    try {
      const errBody = (await putRes.json()) as { message?: string };
      if (errBody.message) {
        message = `${message}: ${errBody.message}`;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(message);
  }

  const result = (await putRes.json()) as { commit?: { html_url?: string } };
  return { commitUrl: result.commit?.html_url };
}

export async function publishAppsToGithub(
  config: GithubSyncConfig,
  apps: HavynApp[],
  notice?: { enabled: boolean; text: string }
): Promise<{ commitUrl?: string }> {
  const catalogEnvelope = {
    notice: {
      enabled: Boolean(notice?.enabled),
      text: (notice?.text || '').trim(),
    },
    apps,
  };
  const formattedJson = `${JSON.stringify(catalogEnvelope, null, 2)}\n`;
  return publishJsonFileToGithub(
    config,
    config.path,
    formattedJson,
    `chore: publish Havyn Store catalog (${new Date().toISOString().slice(0, 19)}Z)`
  );
}

export async function publishRemoteControlsToGithub(
  config: GithubSyncConfig,
  remoteControls: unknown
): Promise<{ commitUrl?: string }> {
  const formattedJson = `${JSON.stringify(remoteControls, null, 2)}\n`;
  return publishJsonFileToGithub(
    config,
    'public/app-controls.json',
    formattedJson,
    `chore: publish remote app controls (${new Date().toISOString().slice(0, 19)}Z)`
  );
}

export async function fetchRemoteControlsFromGithub(
  config: GithubSyncConfig
): Promise<unknown | null> {
  const owner = (config.owner || DEFAULT_GITHUB_SYNC_CONFIG.owner).trim();
  const repo = (config.repo || DEFAULT_GITHUB_SYNC_CONFIG.repo).trim();
  const branch = (config.branch || DEFAULT_GITHUB_SYNC_CONFIG.branch).trim() || 'main';
  const token = config.token?.trim();

  // Step 1: Query GitHub Contents API with cache: 'no-store'
  try {
    const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
      repo
    )}/contents/public/app-controls.json?ref=${encodeURIComponent(branch)}`;

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(endpoint, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (res.ok) {
      const data = (await res.json()) as { content?: string };
      if (data.content) {
        const decoded = decodeUtf8FromBase64(data.content);
        return JSON.parse(decoded);
      }
    }
  } catch (err) {
    console.warn('[RemoteControls] GitHub API fetch fallback triggered:', err);
  }

  // Step 2: Fallback to raw GitHub user content with cache-busting timestamp
  try {
    const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(
      repo
    )}/${encodeURIComponent(branch)}/public/app-controls.json?t=${Date.now()}`;
    const rawRes = await fetch(rawUrl, { cache: 'no-store' });
    if (rawRes.ok) {
      return await rawRes.json();
    }
  } catch (err) {
    console.warn('[RemoteControls] Raw GitHub fetch fallback triggered:', err);
  }

  // Step 3: Fallback to local / public bundled app-controls.json
  try {
    const localRes = await fetch(`./app-controls.json?t=${Date.now()}`, { cache: 'no-store' });
    if (localRes.ok) {
      return await localRes.json();
    }
  } catch {
    // Return null if all attempts fail
  }

  return null;
}


