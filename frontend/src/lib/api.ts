import type {
  MarketPricesResponse,
  TeaRequest,
  TeaResponse,
  LoginResponse,
  AuthUser,
  ChatMessage,
  DemoScreening,
  Hotspot,
  HotspotDetails,
  PublicReport,
  WhitelistApplication,
  WhitelistApplicationList,
  WhitelistStatus,
} from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

// Demo-only credential. Kept in memory so it is never persisted to
// localStorage/sessionStorage, where XSS could read it.
let demoBearerToken: string | null = null;

export function setDemoBearerToken(token: string | null): void {
  demoBearerToken = token;
}

export function clearDemoBearerToken(): void {
  demoBearerToken = null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export interface ReportDownload {
  blob: Blob;
  filename: string;
  reportId: string | null;
  sha256: string | null;
  generatedAt: string | null;
}

export interface ChatResponse {
  status: "ok" | "needs_input";
  reply: string;
  result: TeaResponse | null;
  request_id: string;
}

function apiUrl(path: string): string {
  return `${API_BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const url = apiUrl(path);
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(demoBearerToken
        ? { Authorization: `Bearer ${demoBearerToken}` }
        : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    let detail: unknown;
    try {
      detail = await response.json();
    } catch {
      detail = await response.text();
    }

    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("odrm:unauthorized"));
    }

    throw new ApiError(
      response.status,
      `API request failed (${response.status} ${response.statusText})`,
      detail,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function getMarketPrices(): Promise<MarketPricesResponse> {
  return apiFetch<MarketPricesResponse>("/market-prices", {
    method: "GET",
  });
}

export async function getDetectionHotspots(): Promise<Hotspot[]> {
  return apiFetch<Hotspot[]>("/detection/hotspots", {
    method: "GET",
  });
}

export async function getHotspotDetails(
  hotspotId: string,
): Promise<HotspotDetails> {
  return apiFetch<HotspotDetails>(
    `/detection/hotspots/${encodeURIComponent(hotspotId)}`,
    {
      method: "GET",
    },
  );
}

export async function postTea(request: TeaRequest): Promise<TeaResponse> {
  return apiFetch<TeaResponse>("/tea", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function postChat(messages: ChatMessage[]): Promise<ChatResponse> {
  return apiFetch<ChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify({ messages }),
  });
}

export async function downloadReport(
  request: TeaRequest,
): Promise<ReportDownload> {
  const url = apiUrl("/report");
  const response = await fetch(url, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    let detail: unknown;
    try {
      detail = await response.json();
    } catch {
      detail = await response.text();
    }

    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("odrm:unauthorized"));
    }

    throw new ApiError(
      response.status,
      `API request failed (${response.status} ${response.statusText})`,
      detail,
    );
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? "odrm-esg-report.pdf";

  return {
    blob,
    filename,
    reportId: response.headers.get("x-report-id"),
    sha256: response.headers.get("x-report-sha256"),
    generatedAt: response.headers.get("x-report-generated-at"),
  };
}

export async function getPublicReport(reportId: string): Promise<PublicReport> {
  return apiFetch<PublicReport>(
    `/report/${encodeURIComponent(reportId)}`,
    { method: "GET" },
  );
}

export function getPublicReportPdfUrl(reportId: string): string {
  return apiUrl(`/report/${encodeURIComponent(reportId)}/pdf`);
}

export function getPublicReportWorkbookUrl(reportId: string): string {
  return apiUrl(`/report/${encodeURIComponent(reportId)}/workbook`);
}

export async function postLogin(
  email: string,
  password: string,
): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function getCurrentUser(): Promise<AuthUser> {
  return apiFetch<AuthUser>("/auth/me", {
    method: "GET",
  });
}

export async function postDemoLogin(): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/demo", {
    method: "POST",
    credentials: "include",
  });
}

export async function getDemoScreenings(): Promise<DemoScreening[]> {
  return apiFetch<DemoScreening[]>("/demo/screenings", {
    method: "GET",
  });
}

export async function postLogout(): Promise<void> {
  return apiFetch<void>("/auth/logout", {
    method: "POST",
  });
}

export async function getMyWhitelistApplication(): Promise<WhitelistApplication | null> {
  try {
    return await apiFetch<WhitelistApplication>("/whitelist/application", {
      method: "GET",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function postWhitelistApplication(
  reason: string,
): Promise<WhitelistApplication> {
  return apiFetch<WhitelistApplication>("/whitelist/apply", {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function getWhitelistApplications(
  status?: WhitelistStatus,
): Promise<WhitelistApplicationList> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<WhitelistApplicationList>(`/whitelist/applications${query}`, {
    method: "GET",
  });
}

export async function postWhitelistApplicationApproval(
  applicationId: string,
): Promise<WhitelistApplication> {
  return apiFetch<WhitelistApplication>(
    `/whitelist/applications/${encodeURIComponent(applicationId)}/approve`,
    {
      method: "POST",
    },
  );
}

export async function postWhitelistApplicationRejection(
  applicationId: string,
  reason: string,
): Promise<WhitelistApplication> {
  return apiFetch<WhitelistApplication>(
    `/whitelist/applications/${encodeURIComponent(applicationId)}/reject`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    },
  );
}