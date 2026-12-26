# My Hub

https://dkwo284-max.github.io/ — 나의 앱 모음 입구.

- 앱 추가: `index.html` 의 `APPS` 에 한 줄 (이름·아이콘·주소·설명·업데이트 시각을 읽을 데이터 파일)
- 각 앱은 자기 저장소(예: News_Summary, Whale_Radar)에서 따로 배포되고, 이 페이지는 링크와 상태만 보여줍니다.
- 이 저장소 이름이 `dkwo284-max.github.io` 여야 루트 주소로 열립니다. Settings → Pages → Source: Deploy from a branch → main / (root).

## 예약 작업 · AI 모델

`ai-jobs.json` 은 예약 작업(Claude 예약 작업·GitHub 정기 실행)과 쓰는 모델의 목록입니다. Claude 예약 작업 '마이허브 예약 작업 목록 자동 갱신'(매일 08:41 NZ, 새 대화)이 켜지면 실제 설정과 비교해 달라진 것만 고치고 `checked` 날짜를 바꿉니다(지금은 꺼 둠: 루틴 설정에서 Claude Code Remote 연결과 이 저장소를 붙인 뒤 시험하고 켭니다. 그 전에는 작업이나 모델을 바꾼 사람이 이 파일을 고칩니다)(GitHub 정기 실행 시각은 월요일에만 확인). 공개 파일이라 지시문·계정·번호 같은 것은 넣지 않습니다.

## AI 사용량

Daily Brief · 웨일 레이더 · 로봇 레이더 · SDV 레이더는 각자 자기 Google 프로젝트의 Gemini 키와 할당량을 씁니다. 그래서 앱끼리 하루 몫을 나누던 `budget.json` 은 2026-12-11에 없앴고, 앱별 하루 한도도 두지 않습니다.

- 각 앱의 `scripts/budget.py` 는 항상 "한도 없음"을 돌려줍니다(호출 코드는 그대로 둠). 한 번 실행에서 보내는 요청 수 상한(각 앱 설정의 `max_requests_per_run` 등)은 유지합니다.
- 실제 상한은 Google 프로젝트 할당량입니다. 닿으면(429) 다음 모델로 넘어가거나 그 실행은 AI 없이(규칙·원문) 진행합니다.
- 이 페이지는 각 앱의 `data/ai-usage.json` 을 읽어 오늘·최근 7일 사용량만 보여줍니다(하루 = 오클랜드 00시).
