import { describe, it, expect } from 'vitest';
import ReportPage from './page';

describe('ReportPage', () => {
  it('unwraps the async route params into the report id', async () => {
    const element = await ReportPage({
      params: Promise.resolve({ report_id: 'report-123' }),
    });

    expect(element).toMatchObject({ props: { reportId: 'report-123' } });
  });
});
