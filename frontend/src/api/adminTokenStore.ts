/**
 * 대시보드 토큰 보관: 메모리 + sessionStorage (탭을 닫으면 사라짐)
 */

// sessionStorage: 대시보드 토큰
const ADMIN_TOKEN_STORAGE_KEY = "seoulit.adminToken";

let adminTokenInMemory: string | null = null;

/** 저장된 대시보드 토큰 읽기 (메모리 > sessionStorage) */
export function readAdminToken(): string | null {
  if (adminTokenInMemory === null && typeof window !== "undefined") {
    adminTokenInMemory = window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  }
  return adminTokenInMemory;
}

/** 대시보드 토큰 저장, null 이면 삭제 */
export function saveAdminToken(adminToken: string | null): void {
  adminTokenInMemory = adminToken;
  if (typeof window === "undefined") {
    return;
  }
  if (adminToken === null) {
    window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } else {
    window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, adminToken);
  }
}
