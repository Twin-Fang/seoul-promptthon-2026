"use client";

import { useState, type FormEvent } from "react";
import { createAdminSession } from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { saveAdminToken } from "@/core/adminSessionStore";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { InlineStatus } from "@/design/components/InlineStatus";
import { TextInput } from "@/design/components/TextInput";

// 서버 오류 코드 > 안내 문구
const errorTextByCode: Record<string, string> = {
  UNAUTHORIZED: "아이디 또는 비밀번호가 맞지 않습니다.",
  ANALYSIS_LIMIT_REACHED: "분석 호출 상한에 도달했습니다.",
  RATE_LIMITED: "로그인 시도가 많습니다. 1분 뒤에 다시 시도해 주세요.",
  ADMIN_NOT_CONFIGURED: "관리자 계정이 아직 설정되지 않았습니다.",
};
const DEFAULT_ERROR_TEXT = "로그인하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.";

/** 관리자 로그인: 아이디·비밀번호 > 세션 토큰 저장 */
export function AdminLoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorText(null);
    try {
      const session = await createAdminSession(username, password);
      saveAdminToken(session.token);
    } catch (caughtError) {
      const { code } = toSeoulitApiError(caughtError);
      setErrorText(errorTextByCode[code] ?? DEFAULT_ERROR_TEXT);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-landing px-4 py-12 sm:px-6 sm:py-16">
      <Card className="mx-auto max-w-md">
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <h1 className="text-title font-semibold text-text">관리자 로그인</h1>
          <TextInput
            id="admin-username"
            name="username"
            label="아이디"
            autoComplete="username"
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <TextInput
            id="admin-password"
            name="password"
            type="password"
            label="비밀번호"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {errorText !== null && (
            <InlineStatus tone="danger">{errorText}</InlineStatus>
          )}
          <Button type="submit" isLoading={isSubmitting}>
            로그인
          </Button>
        </form>
      </Card>
    </div>
  );
}
