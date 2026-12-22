# 차사록 — 강림, 차사가 되던 날

제주 무속 신화 〈차사본풀이〉를 바탕으로 한 웹 수사 어드벤처 게임. 제주 콘텐츠 AI 부트캠프 3기 개인 프로젝트.

## 폴더
- `chasarok/` 게임 (HTML·CSS·JavaScript, 설치 없이 실행)
- `기획서_차사록.md` 기획서
- `제작플랜_차사록.md` 일정과 작업 목록, 이미지 목록(부록 A)
- `미니게임_기획.md` 미니게임 10종 기획
- `chasarok/talk/` 발표자료 (HTML 슬라이드 9장): [웹에서 보기](https://hmjw0777.github.io/chasarok/chasarok/talk/)
- `presentation/` 예전 발표자료 (29장, 12월 17일까지)
- `index.html` 저장소 첫 화면 (게임 · 발표자료 · 게임 소개로 가는 링크)

## 실행
```
cd chasarok
node server.js
```
브라우저에서 http://localhost:5173 을 연다. (index.html 을 그냥 더블클릭하면 데이터 파일을 읽지 못한다)

## 모바일판
- 주소: `…/chasarok/m/` (예: https://hmjw0777.github.io/chasarok/chasarok/m/). 같은 게임을 휴대폰 설정으로 연다.
- 휴대폰 설정: 큰 글씨 · 큰 단추, 미니게임 터치 단추, 가벼운 음악(모노 80kbps, `assets/bgm/m/`).
- 휴대폰은 첫 주소로 열어도 화면 크기를 보고 저절로 휴대폰 설정이 켜진다. `m/` 는 기울기 · 크기와 상관없이 켜는 주소다.
- 아이폰은 사파리 '홈 화면에 추가'로 열면 주소창 없이 전체 화면으로 돌아간다.

원본 일러스트 압축 파일(`chasarok_illustrations.zip`)은 용량 때문에 저장소에 넣지 않는다.
