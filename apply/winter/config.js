// 2027 윈터스쿨 온라인 등록 폼(jaaledu.com/apply/winter)의 설정이다. 금액, 기간, 명칭, 문의 번호, 동의 문구는 여기서만 고친다.
// endpoint: 접수를 받는 Apps Script 웹 앱 주소(apps-script/README.md). 상담 신청 양식과 같은 주소다.
// closed: true면 폼이 "접수가 마감되었습니다" 화면만 보인다.
// termsVersion: 동의 문구나 documents를 고치면 올린다. 시트의 "약관 버전" 칸에 남는다.
// fees: 월 금액(원). electiveMonthly는 단과 한 과목의 월 수강료이고 null이면 "수강료는 별도로 안내드립니다"로 보인다.
// electives: 단과 수업 고르기. 비어 있으면 폼에 단과 수업 칸이 나오지 않는다(2026-12-02 뺌. 단과는 따로 신청받는다).
// tabletModels: 태블릿이 있을 때 고르는 기종(선택). tabletNoneNote: "없음"을 고르면 보이는 안내.
// consents: group은 폼의 단계(FEE, PRIVACY, RULES, SIGN). requirement는 REQUIRED 필수, REQUIRED_IF_ACADEMY 프리미엄이나 단과를
//   고르면 필수(아니면 숨김), REQUIRED_IF_PREMIUM 프리미엄이면 필수(아니면 숨김), OPTIONAL 선택(전체 동의에 넣지 않음), NOTICE 고지(체크 없음).
//   code는 시트의 동의 기록에 그대로 남으므로 한번 쓴 code의 뜻을 바꾸지 않는다.
// 온라인 결제는 폼에 없다(2026-12-06). 결제 링크는 접수 뒤 따로 보낸다. 붙이게 되면 처리 위탁 안내에 결제 대행사를 넣는다.
window.JaalWinterConfig = {
  "endpoint": "https://script.google.com/macros/s/AKfycbxddoBfrkmufVxDvTNeonehtMnY3twIIItiQ7NJqok6MedisM2VK9x_5SvvpmuwBkmLdg/exec",
  "closed": false,
  "termsVersion": "2026-12-06",
  "period": {
    "startOn": "2027-01-01",
    "endOn": "2027-02-28",
    "months": 2,
    "holidayNote": "설 당일(2. 7.)만 휴강합니다.",
    "marchNote": "3월 첫 주는 스터디카페 열람실을 무료로 이용할 수 있습니다. 학원 수업과 담임 학습관리는 포함되지 않습니다.",
    "midEnrollmentNote": "중도 등록 요금 기준은 확정 후 안내드립니다."
  },
  "businesses": {
    "cafe": {
      "name": "자알스터디카페",
      "note": ""
    },
    "academy": {
      "name": "자기주도알지 자알학원",
      "note": "변경 전 상호 과수원과학수학학원, 학원등록 제3429호"
    }
  },
  "contacts": [
    {
      "label": "스터디카페",
      "phone": "010-2627-0452"
    },
    {
      "label": "수업",
      "phone": "010-6482-2526"
    },
    {
      "label": "대표",
      "phone": "041-552-2526"
    }
  ],
  "fees": {
    "cafeMonthly": 510000,
    "cafeSemesterMonthly": 360000,
    "academyMonthly": 150000,
    "discountMonthly": 30000,
    "electiveMonthly": null
  },
  "grades": [
    {
      "code": "HIGH_1",
      "label": "고1"
    },
    {
      "code": "HIGH_2",
      "label": "고2"
    },
    {
      "code": "HIGH_3",
      "label": "고3"
    }
  ],
  "courses": [
    {
      "code": "BASIC",
      "name": "베이직 코스",
      "description": "관리형 자습. 열람실 이용, 출결·휴대폰·순찰 관리, 자알e 학습 기록과 데일리·월간 리포트",
      "note": ""
    },
    {
      "code": "PREMIUM",
      "name": "프리미엄 코스",
      "description": "베이직 코스 + 담임 학습관리(면담·계획·복습 점검)",
      "note": "담임 학습관리 수강료 별도(학원 교습비)"
    }
  ],
  "electives": [],
  "tabletModels": ["iPad", "갤럭시 탭", "그 밖의 태블릿"],
  "feeSummary": [
    "윈터스쿨은 2개월(1. 1. ~ 2. 28.) 요금을 한 번에 결제합니다.",
    "학원 교습비(담임 학습관리·단과 수업)는 학원법 시행령의 교습비 반환 기준에 따라 환불합니다.",
    "스터디카페 이용료는 한 달을 30일로 보고 일할 계산해, 이용한 날수만큼을 뺀 금액을 환불합니다."
  ],
  "tabletNote": "자알e는 태블릿 전용 앱이며, 본인 태블릿 지참이 원칙입니다. 태블릿이 있는지 알려 주십시오.",
  "tabletNoneNote": "태블릿이 없으면 자알e 프로그램을 이용할 수 없습니다. 태블릿 대여는 개별로 안내드릴 예정입니다.",
  "consents": [
    {
      "code": "FEE_REFUND",
      "group": "FEE",
      "requirement": "REQUIRED",
      "title": "요금·결제·환불 기준 확인",
      "body": "위 요금·결제·환불 기준을 안내받았으며 이에 동의합니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "PRIVACY_COLLECTION",
      "group": "PRIVACY",
      "requirement": "REQUIRED",
      "title": "개인정보 수집·이용",
      "body": "등록과 출결·생활·학습 관리, 보호자 안내, 요금 정산을 위해 학생과 보호자의 정보를 수집·이용합니다.",
      "details": [
        {
          "label": "수집 항목",
          "value": "이름, 생년월일, 학교·학년, 연락처(학생·보호자), 이메일, 주소, 성적(내신·모의고사), 입·퇴실 시각, 학습 기록(공부 시간·계획·복습), 순찰·벌점 기록, 상담 기록"
        },
        {
          "label": "이용 목적",
          "value": "본인 확인, 출결·생활 관리, 학습 관리와 리포트 제공, 보호자 안내, 요금 정산"
        },
        {
          "label": "보유 기간",
          "value": "입학 상담 시부터 퇴원 시까지. 법령에서 보존하도록 정한 정보는 그 기간 동안 보관"
        }
      ],
      "refusal": "동의를 거부할 권리가 있습니다. 다만 등록과 관리에 꼭 필요한 항목이어서 거부하시면 등록이 어렵습니다."
    },
    {
      "code": "CROSS_BUSINESS_PROVISION",
      "group": "PRIVACY",
      "requirement": "REQUIRED_IF_ACADEMY",
      "title": "사업장 간 개인정보 제공",
      "body": "자알스터디카페(508호)와 자기주도알지 자알학원(507호)은 서로 다른 사업장입니다. 담임이 열람실 이용 기록을 보고 학습을 관리하려면 두 사업장 사이에 정보가 오가야 합니다.",
      "details": [
        {
          "label": "제공받는 자",
          "value": "자알스터디카페 ↔ 자기주도알지 자알학원 (상호 제공)"
        },
        {
          "label": "제공 항목",
          "value": "이름, 학교·학년, 연락처, 입·퇴실 시각, 학습 기록, 순찰·벌점 기록, 상담 기록"
        },
        {
          "label": "제공 목적",
          "value": "담임 학습관리, 데일리·월간 리포트 작성, 보호자 안내"
        },
        {
          "label": "보유 기간",
          "value": "퇴원 시까지"
        }
      ],
      "refusal": "동의를 거부할 권리가 있습니다. 거부하시면 프리미엄 코스와 단과 수업의 학습관리가 어렵습니다."
    },
    {
      "code": "PROCESSING_ENTRUSTMENT",
      "group": "PRIVACY",
      "requirement": "NOTICE",
      "title": "개인정보 처리 위탁 안내",
      "body": "아래 업무는 외부 업체에 맡겨 처리합니다.",
      "details": [
        {
          "label": "인포뱅크 주식회사(비즈고)",
          "value": "카카오 알림톡 발송(등하원·데일리 리포트·결제 안내)"
        },
        {
          "label": "주식회사 카카오",
          "value": "카카오 알림톡 전달"
        },
        {
          "label": "Google LLC (미국)",
          "value": "이 등록 폼에 적은 내용 보관(Google 스프레드시트), 회사 메일 보관과 발송"
        }
      ],
      "refusal": ""
    },
    {
      "code": "CCTV_NOTICE",
      "group": "PRIVACY",
      "requirement": "REQUIRED",
      "title": "영상정보처리기기(CCTV) 운영 안내 확인",
      "body": "시설 안전과 도난·분실 확인, 출결 확인을 위해 CCTV를 운영합니다. 안내받았음을 확인합니다.",
      "details": [
        {
          "label": "설치 목적",
          "value": "시설 안전, 도난·분실 확인, 출결 확인"
        },
        {
          "label": "촬영 범위",
          "value": "열람실, 강의실, 출입구, 복도"
        },
        {
          "label": "보관 기간",
          "value": "촬영일부터 30일"
        },
        {
          "label": "관리 책임자",
          "value": "대표 송진화 (contact@jaaledu.com)"
        }
      ],
      "refusal": ""
    },
    {
      "code": "MARKETING",
      "group": "PRIVACY",
      "requirement": "OPTIONAL",
      "title": "광고성 정보 수신",
      "body": "설명회, 다음 학기·방학 프로그램 안내를 문자·알림톡으로 받습니다.",
      "details": [],
      "refusal": "동의하지 않아도 등록과 이용에 불이익이 없습니다."
    },
    {
      "code": "PHOTO_VIDEO",
      "group": "PRIVACY",
      "requirement": "OPTIONAL",
      "title": "사진·영상 활용",
      "body": "학습 모습이 담긴 사진·영상을 홍보물과 SNS에 사용합니다. 얼굴이 드러나는 경우 게시 전 다시 확인합니다.",
      "details": [],
      "refusal": "동의하지 않아도 등록과 이용에 불이익이 없습니다."
    },
    {
      "code": "RULE_ARRIVAL",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "등원 후 할 일",
      "body": "① 교재·필기구·태블릿 등 학습 준비 ② 일과표와 생활 규정 준수 ③ 식사 시간 외 음식물 반입 금지(물·음료는 가능) ④ 학습 목적 외 태블릿·노트북 사용 금지",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_ATTENDANCE",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "출결 처리",
      "body": "등·하원과 외출 때 입구 출결 패드에 반드시 체크합니다. 결석·지각·조퇴·외출은 자알e 앱으로 사전 신청하며, 신청 내용은 보호자에게 알림톡으로 안내됩니다. 사전 신청이 없으면 무단으로 처리합니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_PHONE",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "휴대폰 제출",
      "body": "열람실 입실 전 전원을 끄거나 비행기 모드로 바꾸어 제출합니다. 일과 중 사용이 필요하면 담임·관리자 허락 후 사용합니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_BELONGINGS",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "학습 방해 물품 확인",
      "body": "다른 학생의 학습권을 지키기 위해 필요한 경우에 한해, 학생이 지켜보는 자리에서 관리자가 소지품을 확인할 수 있습니다. 학습에 방해되는 물품은 하원 때까지 보관합니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_OTHER_FACILITIES",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "타 시설 이용 금지",
      "body": "일과 시간에 허락 없이 외부(다른 층, PC방 등)로 이동하지 않습니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_JAAL_E",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "자알e 사용",
      "body": "자알e 앱에 학습 시간과 계획을 성실히 기록하고, 기록이 데일리·월간 리포트로 보호자에게 전달되는 것에 동의합니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_LEARNING_MANAGEMENT",
      "group": "RULES",
      "requirement": "REQUIRED_IF_PREMIUM",
      "title": "학습관리 참여 (프리미엄 코스)",
      "body": "주간 학습 계획 작성, 데일리온, 담임 면담에 성실히 참여하고 약속한 학습 일정을 지킵니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_PENALTY",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "벌점 규정",
      "body": "벌점 규정 제0~3조를 따릅니다. 누적 20점이면 보호자에게 안내하고, 누적 30점이면 상벌 위원회를 거쳐 제적될 수 있습니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_EXPULSION",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "즉시 제적 사항",
      "body": "교직원의 정당한 지시 불응, 교직원 기만 및 허위 사실 유포, 폭행(언어폭력 포함)·절도, 음란물 소지·시청, 열람실 내 휴대폰 사용, 고의적 기물 파손, 일과 중 흡연은 즉시 제적 사항입니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "RULE_EXPULSION_SETTLEMENT",
      "group": "RULES",
      "requirement": "REQUIRED",
      "title": "제적 시 처리",
      "body": "제적되면 퇴원하며, 요금은 환불 기준에 따라 정산합니다.",
      "details": [],
      "refusal": ""
    },
    {
      "code": "STUDENT_RULES_AGREEMENT",
      "group": "SIGN",
      "requirement": "REQUIRED",
      "title": "학생 본인 동의",
      "body": "학생 본인이 생활 규정을 읽고 동의했습니다.",
      "details": [],
      "refusal": ""
    }
  ],
  "documents": {
    "fees": "<h3>결제</h3>\n<ul>\n  <li>윈터스쿨은 2개월(1. 1. ~ 2. 28.) 요금을 한 번에 결제합니다.</li>\n  <li>3월부터는 학기 요금이 적용되며, 방학(윈터·썸머)에는 이용 시간이 늘어 방학 요금이 적용됩니다.</li>\n  <li>현장 카드 결제가 가능합니다(천안사랑카드는 현장 결제만 가능). 그 밖의 결제 방법은 결제 안내에서 알려 드립니다.</li>\n  <li>인강 수강료, 교재비, 식비는 요금에 포함되지 않습니다.</li>\n</ul>\n<h3>할인</h3>\n<ul>\n  <li>정규수업 등록생: 자알학원 정규수업(특강 제외) 수강 시 스터디카페 이용료 월 할인</li>\n  <li>형제·자매: 스터디카페 이용료 월 할인</li>\n  <li>두 할인은 중복되지 않으며 1인 최대 한 번만 적용됩니다. 학원 교습비에는 할인이 없습니다.</li>\n</ul>\n<h3>학원 교습비 환불 기준</h3>\n<p>학원 교습비(담임 학습관리·단과 수업)는 「학원의 설립·운영 및 과외교습에 관한 법률 시행령」 별표 4의 교습비 반환 기준을 따릅니다.</p>\n<table>\n  <thead><tr><th>반환 사유 발생 시점</th><th>반환 금액</th></tr></thead>\n  <tbody>\n    <tr><td>교습 시작 전</td><td>이미 납부한 교습비 전액</td></tr>\n    <tr><td>총 교습시간의 1/3 경과 전</td><td>납부한 교습비의 2/3</td></tr>\n    <tr><td>총 교습시간의 1/2 경과 전</td><td>납부한 교습비의 1/2</td></tr>\n    <tr><td>총 교습시간의 1/2 경과 후</td><td>반환하지 않음</td></tr>\n  </tbody>\n</table>\n<p>교습 기간이 1개월을 넘는 경우, 반환 사유가 생긴 달은 위 표대로 계산하고 나머지 달의 교습비는 전액 반환합니다.</p>\n<h3>스터디카페 이용료 환불 기준</h3>\n<p>스터디카페 이용료는 한 달을 30일로 보고 일할 계산합니다. 월 이용료를 30으로 나눈 하루 금액에 이용한 날수를 곱한 금액을 빼고 나머지를 환불합니다.</p>\n<p>생활 규정에 따라 제적되는 경우에도 같은 기준으로 환불합니다.</p>",
    "privacy": "<p>관련 법규: 개인정보 보호법 제15조, 제17조, 제22조, 제25조, 제26조. 학생이 미성년자이므로 보호자가 함께 동의합니다.</p>\n<h3>권리 안내</h3>\n<p>제공하신 개인정보는 동의하신 목적 외에는 사용하지 않습니다. 열람·정정·삭제를 원하시면 아래 문의 번호로 요청하실 수 있습니다. 개인정보 보호책임자는 대표 송진화입니다. 개인정보와 관련한 문의는 contact@jaaledu.com으로 보내 주십시오. 자세한 내용은 <a href=\"/privacy/\" target=\"_blank\" rel=\"noopener\">개인정보 처리방침</a>에 있습니다.</p>\n<h3>이 등록 폼에서 받는 정보</h3>\n<p>이 폼에서는 등록에 필요한 항목(학생 이름·학교·학년·생년월일·연락처·이메일, 보호자 성함·관계·연락처, 주소, 정규수업 수강 여부, 형제·자매 등록 여부와 이름, 코스 선택, 태블릿 소지 여부, 알게 된 경로, 요청 사항)만 받습니다. 주민등록번호와 건강 정보는 받지 않습니다. 등록하지 않은 접수 내용은 윈터스쿨 종료 후 30일 뒤 삭제합니다.</p>",
    "guide": "<h3>1. 일과</h3>\n<table class=\"schedule\">\n  <thead><tr><th>시간</th><th>구분</th><th>비고</th></tr></thead>\n  <tbody>\n    <tr><td>07:30 ~ 08:30</td><td>등원</td><td>출결 패드 입실, 휴대폰 제출</td></tr>\n    <tr><td>08:30 ~ 10:00</td><td>1교시</td><td>90분</td></tr>\n    <tr><td>10:00 ~ 10:20</td><td>쉬는 시간</td><td>20분</td></tr>\n    <tr><td>10:20 ~ 12:00</td><td>2교시</td><td>100분</td></tr>\n    <tr><td>12:00 ~ 13:10</td><td>점심</td><td>70분</td></tr>\n    <tr><td>13:10 ~ 14:40</td><td>3교시</td><td>90분</td></tr>\n    <tr><td>14:40 ~ 15:00</td><td>쉬는 시간</td><td>20분</td></tr>\n    <tr><td>15:00 ~ 16:20</td><td>4교시</td><td>80분</td></tr>\n    <tr><td>16:20 ~ 16:40</td><td>쉬는 시간</td><td>20분</td></tr>\n    <tr><td>16:40 ~ 18:00</td><td>5교시</td><td>80분</td></tr>\n    <tr><td>18:00 ~ 19:10</td><td>저녁</td><td>70분</td></tr>\n    <tr><td>19:10 ~ 20:20</td><td>6교시</td><td>70분</td></tr>\n    <tr><td>20:20 ~ 20:30</td><td>쉬는 시간</td><td>10분</td></tr>\n    <tr><td>20:30 ~ 21:30</td><td>7교시</td><td>60분. 21:30 의무 자습 끝</td></tr>\n    <tr><td>21:30 ~ 23:30</td><td>선택 자습</td><td>희망 학생만. 1차 22:30 퇴실, 2차 23:30 퇴실</td></tr>\n  </tbody>\n</table>\n<p>일요일은 자율 등원이며 공휴일은 평일과 같이 운영합니다. 설 당일(2. 7.)은 휴강합니다. 일과는 윈터스쿨 개강 전에 바뀔 수 있으며, 바뀌면 다시 안내드립니다.</p>\n<h3>2. 필수 준수 사항</h3>\n<ul>\n  <li>입실 시간을 지킵니다.</li>\n  <li>원내에서는 대화하지 않습니다. 열람실 안에서는 쪽지·귓속말도 금지하며, 복도와 로비에서도 정숙합니다.</li>\n  <li>교직원의 정당한 지시에 따릅니다. 불응하면 즉시 제적됩니다.</li>\n  <li>열람실에 들어가기 전 휴대폰 전원을 끄거나 비행기 모드로 바꾸어 제출합니다. 열람실 안에서 사용하다 적발되면 즉시 제적됩니다.</li>\n  <li>쉬는 시간에도 휴대폰은 사용하지 않습니다. 필요하면 담임·관리자 허락을 받아 사용합니다.</li>\n  <li>일과 시간에는 흡연하지 않습니다. 열람실에서 담배 냄새가 확인되면 1·2차는 경고와 벌점, 3차는 제적이며, 일과 중 흡연이 적발되면 즉시 제적됩니다.</li>\n  <li>폭행과 절도는 즉시 제적됩니다. 폭행은 쌍방 모두 제적됩니다.</li>\n</ul>\n<h3>3. 출결 · 조퇴 · 외출</h3>\n<ul>\n  <li>등원·하원·외출·복귀 때 입구 출결 패드에 번호를 입력해 체크합니다.</li>\n  <li>결석·지각·조퇴·외출은 자알e 앱에서 미리 신청합니다. 신청 내용은 보호자에게 알림톡으로 안내됩니다.</li>\n  <li>미리 신청하지 않은 조퇴와 외출은 원칙적으로 허용하지 않습니다. 부득이한 경우 보호자 확인 후 처리합니다.</li>\n  <li>등록한 등원 시각에서 15분이 지나도록 도착하지 않으면 보호자에게 알림톡이 발송됩니다.</li>\n  <li>외출 시 복귀 시간을 지킵니다.</li>\n</ul>\n<h3>4. 열람실 규칙</h3>\n<ul>\n  <li>음식은 점심·저녁 시간에만 자기 자리에서 먹을 수 있습니다. 그 외 시간에는 물과 음료만 가능하며, 캔 음료처럼 소리가 나는 제품은 열람실 밖에서 엽니다.</li>\n  <li>자습 시간에는 이동하지 않습니다. 상담 외 개인 용무로 나가면 쉬는 시간에 다시 입실합니다.</li>\n  <li>볼펜 소리, 책 넘기는 소리처럼 소음이 날 수 있는 행동에 주의합니다.</li>\n  <li>자습 시간에는 자지 않습니다. 졸릴 때는 스탠딩 학습존을 이용합니다.</li>\n  <li>다른 학생의 좌석을 사용하지 않습니다.</li>\n</ul>\n<h3>5. 태블릿 · 노트북 등 전자기기</h3>\n<ul>\n  <li>자알e 앱은 모든 학생이 사용합니다. 태블릿은 본인 것을 가져옵니다.</li>\n  <li>열람실 와이파이는 학습 관련 사이트만 접속됩니다.</li>\n  <li>학습 목적 외 사용이 적발되면 벌점이 부여됩니다.</li>\n  <li>유튜브 강좌는 담임·관리자 확인 후 수강합니다. 생기부 작성이나 학교 과제로 오래 사용해야 할 때도 미리 확인을 받습니다.</li>\n  <li>스마트 워치는 착용하지 않습니다.</li>\n  <li>노트북은 무소음 키보드와 마우스를 사용합니다.</li>\n</ul>\n<h3>6. 학습 점검</h3>\n<table>\n  <thead><tr><th>대상</th><th>내용</th></tr></thead>\n  <tbody>\n    <tr><td>전 코스</td><td>자알e 학습 기록, 매일 밤 데일리 리포트(알림톡), 월간 리포트</td></tr>\n    <tr><td>프리미엄 코스</td><td>데일리온(영단어·수학 오답 재풀이), 주간 학습 계획 점검, 담임 면담</td></tr>\n  </tbody>\n</table>\n<p>담임 면담과 데일리온은 학원 호실(507호)에서 진행합니다.</p>\n<h3>7. 벌점 규정</h3>\n<ul>\n  <li>누적 30점: 상벌 위원회 회부 및 제적</li>\n  <li>누적 20점: 보호자 통보</li>\n  <li>벌점은 데일리 리포트로 보호자에게 안내됩니다.</li>\n  <li>첫 등원 후 5일은 계도 기간으로 벌점을 부여하지 않습니다. 즉시 제적 사항은 예외입니다.</li>\n</ul>\n<table>\n  <thead><tr><th>조</th><th>구분</th><th>위반 내용</th><th>벌점</th></tr></thead>\n  <tbody>\n    <tr><td>0조</td><td>즉시 제적</td><td>교직원의 정당한 지시 불응 / 교직원 기만 및 허위 사실 유포 / 폭행(언어폭력·고성·비속어 포함) 및 절도 / 음란물 소지·시청 / 열람실 내 휴대폰 사용 / 고의적 기물 파손 / 일과 중 흡연</td><td>제적</td></tr>\n    <tr><td>1조</td><td>태블릿·전자기기</td><td>학습 목적 외 태블릿 사용 / 스마트 워치 사용</td><td>10점</td></tr>\n    <tr><td>1조</td><td>태블릿·전자기기</td><td>휴대폰 미제출(사용하지 않은 경우) / 전원을 끄거나 비행기 모드로 바꾸지 않고 제출</td><td>5점</td></tr>\n    <tr><td>1조</td><td>태블릿·전자기기</td><td>키보드·마우스 등 소음 발생</td><td>3점</td></tr>\n    <tr><td>2조</td><td>열람실</td><td>대화 금지 위반(귓속말·쪽지 포함) / 자습 시간 중 허가 없이 입실 / 입실·복귀 시간 미준수 / 식사 시간 외 취식</td><td>5점</td></tr>\n    <tr><td>2조</td><td>열람실</td><td>소음 발생(볼펜·캔 음료·얼음컵 등) / 자습 시간 중 수면 3회 적발마다 / 다른 학생 학습 방해</td><td>3점</td></tr>\n    <tr><td>2조</td><td>열람실</td><td>주간 학습 계획 미작성</td><td>1점</td></tr>\n    <tr><td>3조</td><td>원내 생활</td><td>무단결석(사전 신청 없음)</td><td>20점</td></tr>\n    <tr><td>3조</td><td>원내 생활</td><td>무단 지각(연락 없음) / 무단 조퇴·무단 외출</td><td>10점</td></tr>\n    <tr><td>3조</td><td>원내 생활</td><td>지각(병원 진료 등 부득이한 사유 제외, 사전 연락 시에도 부과)</td><td>5점</td></tr>\n    <tr><td>3조</td><td>원내 생활</td><td>사전 신청 없는 조퇴·외출(병가는 증빙 제출 시 삭제) / 원내 소란</td><td>3점</td></tr>\n  </tbody>\n</table>"
  }
};
