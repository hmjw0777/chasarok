# 차사록 안드로이드 앱 (APK)

배포된 게임 주소(`app/build.gradle` 의 `GAME_URL`, 지금은 `https://chasarok.vercel.app/`)를 전체 화면 WebView 로 띄우는 앱이다.
게임 코드가 바뀌면 웹 배포만으로 앱에도 바로 반영된다(앱을 다시 만들 필요 없음). 인터넷이 필요하다.

| 항목 | 내용 |
|---|---|
| 패키지 | `com.hmjw0777.chasarok` |
| 최소 안드로이드 | 7.0 (API 24) |
| 화면 | 가로 고정(기기 방향에 따라 좌우 뒤집힘), 상태 바 · 내비게이션 바 숨김, 화면 꺼짐 방지 |
| 뒤로 가기 | 게임에 Esc 를 보내 열린 창(길잡이 등)을 닫는다. 2초 안에 한 번 더 누르면 앱을 나간다 |
| 연결 끊김 | '저승길이 끊겼습니다' 화면 + '다시 잇기' |
| 바깥 주소 | 게임 주소가 아닌 링크는 기기 브라우저로 연다 |

## 만들기 (시험용 debug APK)
JDK 17 이상, Android SDK(platform 35, build-tools 35)가 필요하다. `local.properties` 에 `sdk.dir=SDK 경로` 를 적는다(저장소에 올리지 않음).
```
gradle assembleDebug
```
결과: `app/build/outputs/apk/debug/app-debug.apk` (안드로이드 기본 debug 키로 서명. 휴대폰에 직접 설치하는 시험 · 제출용)

## 정식 배포(Play 스토어)를 할 때
release 서명 키가 필요하다. 키 파일(`*.jks`)과 비밀번호는 작성자가 직접 만들고 보관한다. 저장소에는 절대 올리지 않는다(`.gitignore` 에 막아 둠).
