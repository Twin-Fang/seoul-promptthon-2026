"use client";

import type { ChartConfiguration } from "chart.js";
import type {
  AccuracyMetrics,
  CallsByTarget,
  ProcessingSummary,
  RecentCall,
  RetrievalStatistics,
} from "@/api/seoulitApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import {
  toAccuracyBars,
  toCallTargetStats,
  toRecentCallPoints,
  toRetrievalBars,
  toTokenSplit,
} from "../dashboardChartData";
import { toCallTargetName } from "../dashboardLabels";
import {
  BAR_RADIUS,
  DashboardChartPanel,
  LINE_WIDTH,
  MAXIMUM_BAR_THICKNESS,
  PERCENT_AXIS_MAXIMUM,
  toAxisOptions,
  toLegendOptions,
} from "./DashboardChartParts";

/** 이 주 토큰 사용: 입력·출력 도넛 (processingSummary 에는 일별 값이 없어 합계로 표현) */
export function TokenSplitChart({ summary }: { summary: ProcessingSummary }) {
  const split = toTokenSplit(summary);
  if (split.length === 0) {
    return null;
  }
  return (
    <DashboardChartPanel title="토큰 사용 비중" description="이 주 분석에 쓴 입력·출력 토큰">
      <ChartCanvas
        ariaLabel="입력 토큰과 출력 토큰의 비중을 보여 주는 도넛 그래프"
        dependencyKey={JSON.stringify(split)}
        heightClassName="h-56"
        createConfiguration={(colors): ChartConfiguration<"doughnut"> => ({
          type: "doughnut",
          data: {
            labels: split.map((part) => part.label),
            datasets: [
              {
                data: split.map((part) => part.count),
                backgroundColor: [colors.ink, colors.accent],
                borderColor: colors.surface,
                borderWidth: 3,
              },
            ],
          },
          options: {
            maintainAspectRatio: false,
            cutout: "62%",
            plugins: { legend: { position: "right", ...toLegendOptions(colors) } },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

/** 호출 대상별 성공·실패 호출 수: 쌓은 가로 막대 */
export function CallsByTargetChart({ callsByTarget }: { callsByTarget: readonly CallsByTarget[] }) {
  const stats = toCallTargetStats(callsByTarget);
  return (
    <DashboardChartPanel title="대상별 호출 수" description="누적 호출 수와 그중 실패">
      <ChartCanvas
        ariaLabel="호출 대상별 성공·실패 호출 수를 보여 주는 쌓은 가로 막대 그래프"
        dependencyKey={JSON.stringify(stats.map((stat) => [stat.target, stat.successCount, stat.failureCount]))}
        heightClassName="h-64"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: stats.map((stat) => toCallTargetName(stat.target)),
            datasets: [
              { label: "성공", data: stats.map((stat) => stat.successCount), backgroundColor: colors.verified, maxBarThickness: MAXIMUM_BAR_THICKNESS },
              { label: "실패", data: stats.map((stat) => stat.failureCount), backgroundColor: colors.accent, maxBarThickness: MAXIMUM_BAR_THICKNESS },
            ],
          },
          options: {
            indexAxis: "y",
            maintainAspectRatio: false,
            plugins: { legend: toLegendOptions(colors) },
            scales: {
              x: { ...toAxisOptions(colors), stacked: true, beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
              y: { ...toAxisOptions(colors), stacked: true, grid: { display: false } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

/** 호출 대상별 평균 응답 시간(초): 가로 막대 */
export function CallDurationChart({ callsByTarget }: { callsByTarget: readonly CallsByTarget[] }) {
  const stats = toCallTargetStats(callsByTarget);
  return (
    <DashboardChartPanel title="대상별 평균 시간" description="호출 1건당 평균 응답 시간(초)">
      <ChartCanvas
        ariaLabel="호출 대상별 평균 응답 시간을 보여 주는 가로 막대 그래프"
        dependencyKey={JSON.stringify(stats.map((stat) => [stat.target, stat.averageSeconds]))}
        heightClassName="h-64"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: stats.map((stat) => toCallTargetName(stat.target)),
            datasets: [
              { label: "평균 시간(초)", data: stats.map((stat) => stat.averageSeconds), backgroundColor: colors.ink, borderRadius: BAR_RADIUS, maxBarThickness: MAXIMUM_BAR_THICKNESS },
            ],
          },
          options: {
            indexAxis: "y",
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ...toAxisOptions(colors), beginAtZero: true },
              y: { ...toAxisOptions(colors), grid: { display: false } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

/** 호출 대상별 토큰: 입력·출력 쌓은 가로 막대 (토큰 기록이 있는 대상만) */
export function TokensByTargetChart({ callsByTarget }: { callsByTarget: readonly CallsByTarget[] }) {
  const stats = toCallTargetStats(callsByTarget).filter((stat) => stat.totalTokens !== null);
  if (stats.length === 0) {
    return null;
  }
  return (
    <DashboardChartPanel title="대상별 토큰" description="토큰 기록이 있는 대상의 누적 입력·출력">
      <ChartCanvas
        ariaLabel="호출 대상별 입력·출력 토큰을 보여 주는 쌓은 가로 막대 그래프"
        dependencyKey={JSON.stringify(stats.map((stat) => [stat.target, stat.inputTokens, stat.outputTokens]))}
        heightClassName="h-56"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: stats.map((stat) => toCallTargetName(stat.target)),
            datasets: [
              { label: "입력", data: stats.map((stat) => stat.inputTokens ?? 0), backgroundColor: colors.ink, maxBarThickness: MAXIMUM_BAR_THICKNESS },
              { label: "출력", data: stats.map((stat) => stat.outputTokens ?? 0), backgroundColor: colors.accent, maxBarThickness: MAXIMUM_BAR_THICKNESS },
            ],
          },
          options: {
            indexAxis: "y",
            maintainAspectRatio: false,
            plugins: { legend: toLegendOptions(colors) },
            scales: {
              x: { ...toAxisOptions(colors), stacked: true, beginAtZero: true },
              y: { ...toAxisOptions(colors), stacked: true, grid: { display: false } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

/** 최근 호출 응답 시간 흐름: 선 (실패한 호출은 주홍 점) */
export function RecentCallDurationChart({ recentCalls }: { recentCalls: readonly RecentCall[] }) {
  const points = toRecentCallPoints(recentCalls);
  if (points.length === 0) {
    return null;
  }
  return (
    <DashboardChartPanel title="최근 호출 응답 시간" description={`최근 ${points.length}건을 시간순으로 (주홍 점은 실패)`}>
      <ChartCanvas
        ariaLabel="최근 호출의 응답 시간 흐름을 보여 주는 선 그래프"
        dependencyKey={JSON.stringify(points)}
        heightClassName="h-64"
        createConfiguration={(colors): ChartConfiguration<"line"> => ({
          type: "line",
          data: {
            labels: points.map((point) => formatSeoulDateTime(point.createdAt)),
            datasets: [
              {
                label: "응답 시간(초)",
                data: points.map((point) => point.durationSeconds),
                borderColor: colors.ink,
                borderWidth: LINE_WIDTH,
                tension: 0,
                pointRadius: 3,
                pointBackgroundColor: points.map((point) => (point.isSuccess ? colors.ink : colors.accent)),
                pointBorderColor: points.map((point) => (point.isSuccess ? colors.ink : colors.accent)),
              },
            ],
          },
          options: {
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ...toAxisOptions(colors), grid: { display: false }, ticks: { ...toAxisOptions(colors).ticks, maxTicksLimit: 6 } },
              y: { ...toAxisOptions(colors), beginAtZero: true },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

interface PercentBarChartProps {
  title: string;
  description: string;
  ariaLabel: string;
  bars: Array<{ label: string; percent: number }>;
}

/** 퍼센트 가로 막대 공통 (0~100 고정 축) */
function PercentBarChart({ title, description, ariaLabel, bars }: PercentBarChartProps) {
  if (bars.length === 0) {
    return null;
  }
  return (
    <DashboardChartPanel title={title} description={description}>
      <ChartCanvas
        ariaLabel={ariaLabel}
        dependencyKey={JSON.stringify(bars)}
        heightClassName="h-56"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: bars.map((bar) => bar.label),
            datasets: [
              { label: "%", data: bars.map((bar) => Math.round(bar.percent * 10) / 10), backgroundColor: colors.verified, borderRadius: BAR_RADIUS, maxBarThickness: MAXIMUM_BAR_THICKNESS },
            ],
          },
          options: {
            indexAxis: "y",
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ...toAxisOptions(colors), min: 0, max: PERCENT_AXIS_MAXIMUM },
              y: { ...toAxisOptions(colors), grid: { display: false } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

/** 정확도 평가 지표: 퍼센트 막대 */
export function AccuracyMetricsChart({ metrics }: { metrics: AccuracyMetrics }) {
  return (
    <PercentBarChart
      title="평가 정확도"
      description="마지막 정확도 평가의 채점 비율 (값이 있는 지표만)"
      ariaLabel="정확도 평가의 정밀도와 재현율을 보여 주는 가로 막대 그래프"
      bars={toAccuracyBars(metrics)}
    />
  );
}

/** 검색 방식별 매칭률: 퍼센트 막대 */
export function RetrievalMatchChart({ retrieval }: { retrieval: RetrievalStatistics }) {
  return (
    <PercentBarChart
      title="검색 방식별 매칭률"
      description="추출 장소 중 공식 장소와 대조된 비율 (누적)"
      ariaLabel="검색 방식별 매칭률을 보여 주는 가로 막대 그래프"
      bars={toRetrievalBars(retrieval)}
    />
  );
}
