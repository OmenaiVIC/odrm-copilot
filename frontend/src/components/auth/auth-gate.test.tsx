import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('auto-authenticates when ?demo=true is present', async () => {
    window.history.replaceState({}, '', '/?demo=true');
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(demoLoginResponse));

    renderWithProviders(
      <AuthGate>
        <div>Demo dashboard</div>
      </AuthGate>,
    );

    expect(await screen.findByText('Demo dashboard')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/demo'),
      expect.objectContaining({ method: 'POST' }),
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
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(demoLoginResponse));

    fireEvent.click(demoButton);

    expect(await screen.findByText('Demo dashboard')).toBeInTheDocument();
  });
});
