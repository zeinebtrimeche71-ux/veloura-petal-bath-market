import { beforeEach, describe, expect, it, vi } from "vitest";

import { endAdminSession, readAdminSession, requireAdmin, signInAdmin } from "./auth";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));

vi.mock("@tanstack/react-start/server", () => ({
  getCookie: mocks.getCookie,
  setCookie: mocks.setCookie,
  deleteCookie: mocks.deleteCookie,
  getRequestIP: vi.fn(),
}));

vi.mock("./supabase", () => ({
  getAdminLoginClient: () => ({ rpc: mocks.rpc }),
}));

const email = "admin@example.test";
const token = "a".repeat(64);

describe("dashboard authentication", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("sets an HTTP-only cookie after Supabase accepts an admin password", async () => {
    mocks.rpc.mockResolvedValue({ data: token, error: null });
    expect(await signInAdmin(" ADMIN@example.test ", " password ")).toBe(true);
    expect(mocks.rpc).toHaveBeenCalledWith("veloura_admin_login", { p_email: email, p_password: " password " });
    expect(mocks.setCookie).toHaveBeenCalledWith(
      "veloura_admin",
      token,
      expect.objectContaining({ httpOnly: true, maxAge: 28800 }),
    );
  });

  it.each([null, "invalid-token"])("denies login without a valid database token", async (data) => {
    mocks.rpc.mockResolvedValue({ data, error: null });
    expect(await signInAdmin(email, "password")).toBe(false);
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("checks the database session on every protected request", async () => {
    mocks.getCookie.mockReturnValue(token);
    mocks.rpc.mockResolvedValueOnce({ data: email, error: null });
    expect(await requireAdmin()).toEqual({ email });
    expect(mocks.rpc).toHaveBeenCalledWith("veloura_admin_session", { p_token: token });

    mocks.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(requireAdmin()).rejects.toThrow("UNAUTHORIZED");
  });

  it("denies missing and invalid tokens", async () => {
    expect(await readAdminSession()).toBeNull();
    expect(mocks.rpc).not.toHaveBeenCalled();
    mocks.getCookie.mockReturnValue("expired-token");
    await expect(requireAdmin()).rejects.toThrow("UNAUTHORIZED");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("revokes the database session and clears the dashboard cookie on logout", async () => {
    mocks.getCookie.mockReturnValue(token);
    mocks.rpc.mockResolvedValue({ error: null });
    await endAdminSession();
    expect(mocks.rpc).toHaveBeenCalledWith("veloura_admin_logout", { p_token: token });
    expect(mocks.deleteCookie).toHaveBeenCalledWith(
      "veloura_admin",
      expect.objectContaining({ path: "/" }),
    );
  });
});
