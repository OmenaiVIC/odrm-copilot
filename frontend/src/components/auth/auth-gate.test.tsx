import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { clearDemoBearerToken } from '@/lib/api';
import { AuthGate } from './auth-gate';
import { AuthProvider } from './auth-provider';

global.fetch = vi.fn();

const demoLoginResponse = {
  access_token: 'demo-token',
  token_type: 'bearer',
  expires_in: 1800,
  user: { id: 'demo', email: 'demo@example.com', role: 'demo_reviewer' },
};

const jsonResponse = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 401 ? 'Unauthorized' : 'OK',
    json: async () => body,
  }) as Response;

const mockDemoSession = () => {
  vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.includes('/auth/demo')) {
      return Promise.resolve(jsonResponse(demoLoginResponse));
    }
    return Promise.resolve(jsonResponse(demoLoginResponse.user));
  });
};

const mockDemoSessionRequiringBearer = () => {
  vi.mocked(fetch).mockImplementation(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/auth/demo')) {
        return Promise.resolve(jsonResponse(demoLoginResponse));
      }
      const headers = (init?.headers ?? {}) as Record<string, string>;
      if (headers.Authorization === `Bearer ${demoLoginResponse.access_token}`) {
        return Promise.resolve(jsonResponse(demoLoginResponse.user));
      }
      return Promise.resolve(jsonResponse({ detail: 'Not authenticated' }, 401));
    },
  );
};

const renderWithProviders = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
      }
    >
      <AuthProvider>{ui}</AuthProvider>
    </QueryClientProvider>,
  );

describe('AuthGate demo access', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    clearDemoBearerToken();
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('auto-authenticates when ?demo=true is present', async () => {
    window.history.replaceState({}, '', '/?demo=true');
    mockDemoSession();

    renderWithProviders(
      <AuthGate>
        <div>Demo dashboard</div>
      </AuthGate>,
    );

    expect(await screen.findByText('Demo dashboard')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/demo'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/me'),
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    );

    const calls = vi.mocked(fetch).mock.calls;
    const demoIndex = calls.findIndex(([input]) =>
      String(input).includes('/auth/demo'),
    );
    const meIndex = calls.findIndex(([input]) => String(input).includes('/auth/me'));
    expect(demoIndex).toBeGreaterThanOrEqual(0);
    expect(meIndex).toBeGreaterThan(demoIndex);
  });

  it('authenticates with an in-memory bearer token when the cookie is blocked', async () => {
    window.history.replaceState({}, '', '/?demo=true');
    mockDemoSessionRequiringBearer();

    renderWithProviders(
      <AuthGate>
        <div>Demo dashboard</div>
      </AuthGate>,
    );

    expect(await screen.findByText('Demo dashboard')).toBeInTheDocument();

    const meCall = vi
      .mocked(fetch)
      .mock.calls.find(([input]) => String(input).includes('/auth/me'));
    expect(meCall).toBeDefined();
    expect(meCall?.[1]).toEqual(
      expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({
          Authorization: `Bearer ${demoLoginResponse.access_token}`,
        }),
      }),
    );
    expect(JSON.stringify(localStorage)).not.toContain(
      demoLoginResponse.access_token,
    );
    expect(JSON.stringify(sessionStorage)).not.toContain(
      demoLoginResponse.access_token,
    );
  });

  it('offers a Launch Live Demo button to anonymous visitors', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({ detail: 'Not authenticated' }, 401),
    );

    renderWithProviders(
      <AuthGate>
        <div>Demo dashboard</div>
      </AuthGate>,
    );

    const demoButton = await screen.findByRole('button', { name: 'Launch Live Demo' });
    mockDemoSession();

    fireEvent.click(demoButton);

    expect(await screen.findByText('Demo dashboard')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/demo'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/me'),
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    );
  });
});
