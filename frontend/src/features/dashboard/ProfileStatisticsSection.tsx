"use client";

import { fetchProfileStatistics, type ProfileStatistics } from "@/api/seoulitProfileApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { DataTable } from "@/design/components/DataTable";
import { getProfileMessages } from "@/i18n/profileMessages";
import { DashboardSection } from "./DashboardSection";

type ProfileGroup = ProfileStatistics["groups"][number];

/** 동의한 여행자 정보 구역: 항목별 건수 표 (5건 미만은 서버가 숨김) */
export function ProfileStatisticsSection() {
  const statisticsResource = useRemoteResource(fetchProfileStatistics);

  return (
    <DashboardSection
      title="여행자 정보"
      description="수집에 동의한 익명 입력의 항목별 건수입니다. 사람 수가 아니라 제출 건수이며, 5건 미만인 값은 숨깁니다."
      resource={statisticsResource}
      isOptionalFeature
    >
      {(statistics) => <ProfileStatisticsBody statistics={statistics} />}
    </DashboardSection>
  );
}

function ProfileStatisticsBody({ statistics }: { statistics: ProfileStatistics }) {
  const messages = getProfileMessages("ko");
  const countryNames = new Intl.DisplayNames(["ko"], { type: "region" });
  const dimensionNames: Record<ProfileGroup["dimension"], string> = {
    countryCode: messages.countryLabel,
    ageGroup: messages.ageLabel,
    gender: messages.genderLabel,
    interest: messages.interestLabel,
    condition: messages.conditionLabel,
  };
  const toValueName = ({ dimension, value }: ProfileGroup) => {
    if (dimension === "countryCode") {
      return countryNames.of(value) ?? value;
    }
    const nameByValue = {
      ageGroup: messages.ageNames,
      gender: messages.genderNames,
      interest: messages.interestNames,
      condition: messages.conditionNames,
    }[dimension];
    return nameByValue[value] ?? value;
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-muted">전체 {statistics.totalCount}건</p>
      {statistics.groups.length === 0 ? (
        <p className="text-sm text-text-muted">{statistics.minimumGroupSize}건 이상 모인 값이 아직 없습니다</p>
      ) : (
        <DataTable paginationName="profile-statistics"
          caption="여행자 정보 항목별 건수"
          columns={[
            { columnKey: "dimension", header: "항목", renderCell: (group) => dimensionNames[group.dimension] },
            { columnKey: "value", header: "값", renderCell: toValueName },
            { columnKey: "count", header: "건수", renderCell: (group) => group.count, isNumeric: true },
          ]}
          rows={statistics.groups}
          getRowKey={(group) => `${group.dimension}.${group.value}`}
        />
      )}
    </div>
  );
}
