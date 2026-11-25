"use client";

import { useState, type FormEvent } from "react";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { InlineStatus } from "@/design/components/InlineStatus";
import { TextInput } from "@/design/components/TextInput";
import { toDashboardErrorText } from "./dashboardLabels";

interface DashboardPasswordGateProps {
  onLoginRequested: (password: string) => Promise<void>;
}

/** 비밀번호 입력 화면: 관리자 비밀번호가 설정된 서버에서만 표시 */
export function DashboardPasswordGate({
  onLoginRequested,
}: DashboardPasswordGateProps) {
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginErrorText, setLoginErrorText] = useState<string | null>(null);

  const onFormSubmitted = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    setIsSubmitting(true);
    setLoginErrorText(null);
    try {
      await onLoginRequested(password);
    } catch (caughtError) {
      const apiError = toSeoulitApiError(caughtError);
      setLoginErrorText(
        apiError.code === "UNAUTHORIZED"
          ? "비밀번호가 맞지 않습니다."
          : toDashboardErrorText(apiError),
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-dialog py-16">
      <Card>
        <form onSubmit={onFormSubmitted} className="flex flex-col gap-4">
          <div>
            <h1 className="font-display text-title text-text">재단 대시보드</h1>
            <p className="mt-1 text-sm text-text-muted">
              관리자 비밀번호를 입력해 주세요. 로그인 상태는 이 탭을 닫으면
              사라집니다.
            </p>
          </div>
          <TextInput
            id="admin-password"
            type="password"
            autoComplete="current-password"
            label="비밀번호"
            value={password}
            disabled={isSubmitting}
            onChange={(changeEvent) => setPassword(changeEvent.target.value)}
          />
          {loginErrorText !== null && (
            <InlineStatus tone="danger">{loginErrorText}</InlineStatus>
          )}
          <Button
            type="submit"
            isLoading={isSubmitting}
            disabled={password === ""}
          >
            들어가기
          </Button>
        </form>
      </Card>
    </div>
  );
}
