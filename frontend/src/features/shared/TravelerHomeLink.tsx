"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  getBrowserSessionStorage,
  removeSessionSnapshot,
} from "@/core/sessionSnapshot";
import { LAST_ANALYSIS_STORAGE_KEY } from "@/core/storageKeys";

interface TravelerHomeLinkProps {
  className?: string;
  isCurrentPage?: boolean;
  // 이미 여행자 화면이면 그 화면이 첫 화면으로 되돌림
  onTravelerHomeRequested?: () => void;
  children: ReactNode;
}

/** 여행자 첫 화면으로 가는 링크: 보관한 마지막 결과를 지우고 이동 (로고, "장소 찾기") */
export function TravelerHomeLink({
  className,
  isCurrentPage = false,
  onTravelerHomeRequested,
  children,
}: TravelerHomeLinkProps) {
  return (
    <Link
      href="/"
      aria-current={isCurrentPage ? "page" : undefined}
      className={className}
      onClick={() => {
        removeSessionSnapshot(getBrowserSessionStorage(), LAST_ANALYSIS_STORAGE_KEY);
        onTravelerHomeRequested?.();
      }}
    >
      {children}
    </Link>
  );
}
