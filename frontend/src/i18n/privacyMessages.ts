import type { UiLanguage } from "@/api/seoulitApiTypes";

/**
 * 개인정보처리방침 문구. 법률 검토를 거치지 않은 초안 (#97)
 * 보존 90일: backend application.yml 의 seoulit.retention.analysis-retention-days 와 함께 바꿔야 함
 */
export interface PrivacyMessages {
  title: string;
  draftNotice: string;
  sections: Array<{ heading: string; lines: string[] }>;
}

const privacyMessagesByLanguage: Record<UiLanguage, PrivacyMessages> = {
  ko: {
    title: "개인정보처리방침",
    draftNotice: "법률 검토를 거치지 않은 초안입니다.",
    sections: [
      {
        heading: "수집 항목",
        lines: [
          "국적, 연령대, 성별, 관심사, 여행 조건 (모두 선택 사항)",
          "보낸 시각",
          "이름, 연락처, 기기 식별자, IP 주소는 이 기록에 저장하지 않습니다.",
          "반복 요청을 막기 위해 IP 주소를 해시로 바꿔 서버 메모리에 최대 10분 보관하며, 위 기록과 연결하지 않습니다.",
        ],
      },
      {
        heading: "수집 목적",
        lines: [
          "국적·연령대 등에 따라 어떤 정보를 많이 찾는지 집계해 관광 안내를 개선합니다.",
          "관리자 화면에는 항목별 건수만 보이며, 5건 미만인 값은 표시하지 않습니다.",
        ],
      },
      {
        heading: "보유 기간",
        lines: ["보낸 날부터 90일. 지난 기록은 하루 한 번 자동으로 삭제합니다."],
      },
      {
        heading: "동의를 거부할 권리",
        lines: [
          "동의하지 않아도 되며, 모든 기능을 그대로 이용할 수 있습니다.",
          "동의하지 않으면 입력한 정보는 이 브라우저에만 저장되고 서버로 보내지 않습니다.",
          "서버 기록은 누구의 것인지 알 수 없어 개별 삭제가 어렵고, 보유 기간이 지나면 삭제됩니다.",
          "브라우저에 저장한 정보는 브라우저의 사이트 데이터 삭제로 지울 수 있습니다.",
        ],
      },
      {
        heading: "하트로 저장한 장소",
        lines: [
          "하트를 누르면 장소 이름, 분류, 누른 시각, 보고 있던 분석 결과, 화면 언어를 서버에 저장합니다.",
          "같은 하트를 두 번 세지 않으려고 브라우저가 만든 무작위 값을 해시로 바꿔 함께 저장합니다. 이름, 연락처, IP 주소, 위에서 입력한 정보는 연결하지 않습니다.",
          "어떤 장소가 많이 저장되는지 집계해 관광 안내를 개선하는 데 씁니다.",
          "하트를 해제하면 서버 기록도 삭제하고, 남은 기록은 누른 날부터 90일 뒤 삭제합니다.",
        ],
      },
      { heading: "문의처", lines: ["팀 확정 필요"] },
    ],
  },
  en: {
    title: "Privacy policy",
    draftNotice: "This is a draft that has not been reviewed by a lawyer.",
    sections: [
      {
        heading: "What we collect",
        lines: [
          "Nationality, age group, gender, interests and travel needs (all optional)",
          "The time it was sent",
          "This record holds no name, contact details, device identifier or IP address.",
          "To stop repeated requests, a hash of your IP address stays in server memory for up to 10 minutes. It is not linked to the record.",
        ],
      },
      {
        heading: "Why we collect it",
        lines: [
          "To count which information people look for by nationality, age group and so on, and improve travel guidance.",
          "The admin screen shows counts only, and hides any value with fewer than 5 records.",
        ],
      },
      {
        heading: "How long we keep it",
        lines: ["90 days from the day it was sent. Older records are deleted automatically once a day."],
      },
      {
        heading: "Your right to refuse",
        lines: [
          "You do not have to agree. Every feature works the same.",
          "If you do not agree, your answers stay in this browser and are not sent to the server.",
          "Records on the server cannot be traced to you, so we cannot delete one on request. They are deleted when the period ends.",
          "You can remove what is saved in your browser by clearing this site's data.",
        ],
      },
      {
        heading: "Places you save with the heart",
        lines: [
          "When you tap a heart, we store the place name, its category, the time, the result you were viewing and the screen language.",
          "So that one heart is not counted twice, we also store a hash of a random value made by your browser. It is not linked to your name, contact details, IP address or the answers above.",
          "We use it to see which places people save and improve travel guidance.",
          "Removing the heart deletes the record. Other records are deleted 90 days after you tapped.",
        ],
      },
      { heading: "Contact", lines: ["To be decided by the team"] },
    ],
  },
};

export function getPrivacyMessages(uiLanguage: UiLanguage): PrivacyMessages {
  return privacyMessagesByLanguage[uiLanguage];
}
