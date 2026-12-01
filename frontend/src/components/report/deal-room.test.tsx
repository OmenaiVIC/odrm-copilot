import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DealRoom } from './deal-room';
import { PUBLIC_REPORT } from '@/test/fixtures/public-report';

const mocks = vi.hoisted(() => ({ sha256Hex: vi.fn() }));

vi.mock('@/lib/hash', () => ({ sha256Hex: mocks.sha256Hex }));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getPublicReport: vi.fn(),
  };
});

import { ApiError, getPublicReport } from '@/lib/api';

function renderDealRoom(reportId = PUBLIC_REPORT.report_id) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <DealRoom reportId={reportId} />
    </QueryClientProvider>
  );
}

describe('DealRoom', () => {
  beforeEach(() => {
    vi.mocked(getPublicReport).mockReset();
    mocks.sha256Hex.mockReset();
    mocks.sha256Hex.mockResolvedValue(PUBLIC_REPORT.sha256);
  });

  it('renders the public report without an authenticated shell', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(PUBLIC_REPORT);

    renderDealRoom();

    expect(
      await screen.findByRole('heading', { name: /flare-gas valorization report/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/public deal room/i)).toBeInTheDocument();
    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
    expect(getPublicReport).toHaveBeenCalledWith(PUBLIC_REPORT.report_id);
  });

  it('shows the executive KPIs and integrity fingerprint', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(PUBLIC_REPORT);

    renderDealRoom();

    expect(await screen.findByText('42.50%')).toBeInTheDocument();
    expect(screen.getByText('18 Months')).toBeInTheDocument();
    expect(screen.getByText('10 tonnes CO2e / day')).toBeInTheDocument();
    expect(screen.getByText(PUBLIC_REPORT.sha256)).toBeInTheDocument();
    expect(screen.getByText(/anchored on stellar testnet/i)).toBeInTheDocument();
  });

  it('links directly to the PDF and workbook artifacts', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(PUBLIC_REPORT);

    renderDealRoom();

    const pdf = await screen.findByRole('link', {
      name: /download executive pdf/i,
    });
    const workbook = screen.getByRole('link', {
      name: /download regulatory workbook/i,
    });

    expect(pdf).toHaveAttribute(
      'href',
      expect.stringContaining(`/report/${PUBLIC_REPORT.report_id}/pdf`)
    );
    expect(workbook).toHaveAttribute(
      'href',
      expect.stringContaining(`/report/${PUBLIC_REPORT.report_id}/workbook`)
    );
  });

  it('opens the trust modal and verifies the canonical payload hash', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(PUBLIC_REPORT);

    renderDealRoom();

    fireEvent.click(
      await screen.findByRole('button', { name: /verify sha-256/i })
    );

    expect(
      await screen.findByText('Browser-Verified Hash Match')
    ).toBeInTheDocument();
    expect(mocks.sha256Hex).toHaveBeenCalledWith(PUBLIC_REPORT.canonical_payload);
  });

  it('shows a not-found state for a missing report', async () => {
    vi.mocked(getPublicReport).mockRejectedValue(
      new ApiError(404, 'Not Found', {
        code: 'REPORT_NOT_FOUND',
        message: 'Report not found.',
      })
    );

    renderDealRoom('missing-report');

    expect(await screen.findByText('Report not found')).toBeInTheDocument();
    expect(
      screen.getByText(/the link may be expired or incorrect/i)
    ).toBeInTheDocument();
  });
});
