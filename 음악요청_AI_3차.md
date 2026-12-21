# 음악 AI 요청서 3차 — 새 곡 2 · 효과음 재료 3 (Suno, Claude in Chrome용)

작성 2026-12-21. 작성자: "추가로 필요한 효과음이나 음악 있으면 suno를 통해서 만들 예정. 요청은 claude in chrome 사용."

> **상태: 12-21 반영.** Suno 원본 10개 → `assets/bgm/boss.mp3` · `trickster.mp3`(+ `m/` 휴대폰판), `assets/sfx/` 6개. 처리 기록은 맨 아래 '받은 결과'.
> - 귀로 들어 본 확인(목소리 · 일본 · 중국 악기 · boss 첫 몇 초 긴장)과 게임 안 소리 크기 균형은 아직(UNKNOWN).

## 무엇을, 왜

| 번호 | 받을 것 | 쓰는 곳 | 왜 |
|---|---|---|---|
| ① | `boss.mp3` (곡) | 염라대왕 전투 (`battle_04` · `battle_04r`) | 마지막 보스가 잡귀 전투와 같은 곡을 쓴다 |
| ② | `trickster.mp3` (곡) | 외전 2 탐문 · 냇가 (`ext2_hub` ~ `ext2_after`, 전투 제외) | 동방삭 외전에 맞는 능청스러운 곡이 없다 |
| ③ | `awaken.mp3` (재료) | 극의 전체 화면 컷인 | 지금은 컷인에 소리가 없었다(합성 소리를 임시로 넣음) |
| ④ | `victory.mp3` (재료) | 전투 승리 | 합성 소리가 장난감 같다 |
| ⑤ | `percussion.mp3` (재료) | 징 · 북 · 꽹과리 효과음(`gong` · `drum` · `hit` · `clang`) | 가장 자주 나는 소리인데 합성이라 얇다 |

- ③~⑤는 Suno가 '노래'를 만들기 때문에 효과음 그대로는 나오지 않는다. **앞부분 몇 초만 Claude(Claude Code)가 잘라** 효과음으로 쓴다.
  - 그래서 "첫 박부터 크게 치고 시작"하도록 요청한다.
- 크레딧: 만들기 한 번에 두 곡이 나온다. 무료 요금제는 하루 크레딧이 정해져 있다. 모자라면 ①②부터 만든다.
- 약관: 무료 요금제 곡의 사용 범위는 Suno 약관을 확인한다. 크레딧 화면의 "음악: Suno로 생성"에 포함된다.

---

## Claude in Chrome에 붙여 넣을 명령

아래 상자를 통째로 복사해 Claude in Chrome에 붙여 넣는다. Suno에는 미리 로그인해 둔다.

```
suno.com 에서 국악 배경음악과 효과음 재료를 만들어 줘. 나는 이미 로그인해 있어.

지킬 것:
- 결제, 요금제 변경, 계정 설정 변경은 하지 마. 크레딧이 모자라면 거기서 멈추고 몇 번째까지 했는지 알려 줘.
- 가사는 쓰지 마. 모든 곡은 Instrumental(연주곡)로 만들어.
- 곡을 공개(Publish)하거나 공유하지 마.

순서 (아래 5곡을 ①부터 차례로):
1. 왼쪽 메뉴에서 Create 를 연다.
2. Custom(또는 Advanced) 모드를 켠다. Instrumental 스위치를 켠다.
3. Style(Style of Music) 칸에 그 곡의 STYLE 문장을 통째로 붙여 넣는다.
4. Exclude styles(제외할 스타일) 칸이 있으면 그 곡의 EXCLUDE 문장을 넣는다. 없으면 건너뛴다.
5. Title 칸에 그 곡의 TITLE 을 넣는다.
6. Create 를 누르고, 두 곡이 다 만들어질 때까지 기다린다.
7. 두 곡을 모두 MP3 로 내려받는다 (곡의 … 메뉴 → Download → MP3 Audio).
8. 다음 곡으로 넘어간다.

다 끝나면 곡마다 TITLE, 내려받은 파일 이름 두 개, 길이를 표로 알려 줘.

① TITLE: boss
STYLE: Instrumental, no vocals. Traditional Korean gugak, Korean instruments only. Final boss battle against the King of the Underworld. Fast hwimori rhythm on janggu and big buk drums, jing crashes on every phrase, piercing taepyeongso melody, ajaeng and geomungo low drones, kkwaenggwari driving the beat. Gyemyeonjo mode, dark, majestic and terrifying, relentless intensity from the very first second. About 2 minutes, loopable, no fade-out.
EXCLUDE: vocals, koto, shamisen, erhu, guzheng, synth, EDM, rock drums, electric guitar, orchestra

② TITLE: trickster
STYLE: Instrumental, no vocals. Traditional Korean gugak, Joseon-era Jeju folk feel, Korean instruments only. A sly, playful old trickster who has fooled death for three thousand years. Light semachi rhythm on janggu, teasing danso and piri phrases that hop and slide, plucked gayageum answering like a joke, a few playful pauses. Pyeongjo mode, mischievous and warm, mid tempo, not scary. About 2 minutes, loopable, no fade-out.
EXCLUDE: vocals, koto, shamisen, erhu, guzheng, synth, EDM, western drums, piano, orchestra

③ TITLE: awaken
STYLE: Instrumental, no vocals. Traditional Korean gugak percussion. Starts instantly on the first beat with one enormous unison hit: jing crash, big buk drum and a taepyeongso shout together, then the jing rings out. Short and explosive, like a hero unleashing a secret technique. Very loud attack, no intro, no build-up.
EXCLUDE: vocals, synth, EDM, cinematic trailer braams, orchestra, western drums

④ TITLE: victory
STYLE: Instrumental, no vocals. Traditional Korean samulnori. Starts instantly with a short triumphant flourish: kkwaenggwari rapid rolls, janggu and buk hits, ending on a bright jing crash, then a cheerful pungmul groove. Victory after a battle. No intro, no build-up.
EXCLUDE: vocals, synth, EDM, orchestra, western drums, brass fanfare

⑤ TITLE: percussion
STYLE: Instrumental, no vocals. Solo traditional Korean percussion, very sparse and dry. Single isolated strikes with long silences between them: one jing strike left to ring, silence, one deep buk drum hit, silence, one kkwaenggwari strike, silence, repeat slowly. No melody, no rhythm pattern, no other instruments.
EXCLUDE: vocals, melody, synth, EDM, orchestra, western drums, ambient pads
```

---

## 받은 뒤 (작성자 → Claude Code)

1. 받은 MP3를 이 대화에 올리거나 `chasarok_원본보관/`에 넣는다. 곡마다 두 버전 중 마음에 드는 것을 골라도 되고, 둘 다 올려도 된다(Claude가 고르고 이유를 적는다).
2. Claude가 할 일:
   - ①② 음량 맞추기 · 이음매 다듬기 → `assets/bgm/boss.mp3` · `trickster.mp3`, 휴대폰용 가벼운 판 `assets/bgm/m/`.
   - ③~⑤ 필요한 몇 초만 잘라 페이드 → `assets/sfx/awaken.mp3` · `victory.mp3` · `gong.mp3` · `drum.mp3` · `hit.mp3` · `clang.mp3`.
   - 넣으면 코드는 그대로 그 파일을 쓴다. 게임 안에서 소리 크기를 맞춘다.
3. 들어 볼 것: 사람 목소리가 없는가 · 고토나 얼후 같은 일본 · 중국 악기 소리가 없는가 · ①은 첫 몇 초부터 긴장이 서는가.

---

## 받은 결과 (2026-12-21 처리 기록)

Suno 원본 10개 → 게임용 8개. 넣을 위치는 이 묶음의 폴더 구조 그대로 `chasarok/assets/` 아래.

### 배경음악 (반복용)

| 파일 | 고른 원본 | 쓴 구간 | 길이 | 고른 이유 |
|---|---|---|---|---|
| `bgm/boss.mp3` | boss_1 (91초) | 2.0초 ~ 76.9초 | 75초 | 반복 구간이 boss(48초)보다 훨씬 길다. 마지막 보스전은 길어서 덜 되풀이되는 쪽. |
| `bgm/trickster.mp3` | trickster (127초) | 6.1초 ~ 110.6초 | 104초 | trickster_1과 길이가 비슷하고 이음매 점수가 더 높다. |

- 이음매: 곡 끝 지점 E 뒤에 이어지던 소리와 곡 처음을 3초 교차(같은 세기 곡선). E는 처음 4초와 화성 · 리듬이 가장 닮은 곳을 계산으로 고름. 원곡의 끝맺음(마무리 가락 · 잦아듦)은 버림.
- 음량: 기존 8곡과 같게 -16.5 LUFS, 48kHz 스테레오 128kbps. 휴대폰판 `bgm/m/`은 기존 방식 그대로(`ffmpeg -i X.mp3 -ac 1 -ar 44100 -b:a 80k m/X.mp3`).
- 확인: bgm.js `edges()`처럼 이어 붙였을 때 이음매 튐이 평소 이웃 샘플 차이보다 작음(딸깍 없음).

### 효과음

| 파일 | 길이 | 만든 방법 |
|---|---|---|
| `sfx/gong.mp3` | 2.4초 | percussion_1 9.43초의 징 한 번(울림 끝까지) |
| `sfx/hit.mp3` | 0.9초 | percussion 9.73초의 센 북 한 번 |
| `sfx/drum.mp3` | 0.5초 | percussion 4.00초의 가벼운 북 한 번 |
| `sfx/clang.mp3` | 0.3초 | percussion 7.30초의 쇳소리 한 번 |
| `sfx/awaken.mp3` | 2.35초 | awaken_1 3.21초의 가장 큰 합타 + 위 센 북 + 위 징 울림 겹침. 컷인 2.4초 안에 끝남 |
| `sfx/victory.mp3` | 4.1초 | victory 0.41초부터 잔가락 약 2.6초 → percussion 첫 징 + 쇳소리로 끝맺음 |

- Suno가 ③④를 '한 방'이 아니라 계속 치는 장단으로 만들어, 자르기만으로는 요청한 모양(크게 한 번 → 징 울림 / 잔가락 → 징)이 나오지 않았다. 그래서 같은 재료 안의 낱소리를 겹쳤다.
- 세기: 최대 -1 dBFS 안팎으로 맞춤. 게임 안 균형(합성 소리 · 배경음악 대비)은 아직 안 맞춤 → fx.js에서 조정.
- 44.1kHz 스테레오 128kbps.
- 게임 안 음량(12-21, `fx.js` `SFX_GAIN`): 100ms 세기를 합성 소리와 견주니 drum +5 · hit +3 · gong +10 · clang +18 · awaken +3 · victory +15 dB였다. 합성 소리보다 2~4dB 크게 들리도록 victory 0.3 · gong 0.45 · drum 0.75 · hit 0.95 · clang 0.18 · awaken 1로 줄였다. 귀로 듣고 다시 맞출 값.

### 아직 확인 안 한 것 (UNKNOWN)

- 귀로 들어 본 확인: 사람 목소리 · 고토 · 얼후 같은 소리가 없는지, boss가 첫 몇 초부터 긴장이 서는지. 처리는 파형 · 주파수 분석으로만 했다.
- 효과음 이름과 실제 악기의 일치(북 · 꽹과리 구분)는 소리 모양으로 추정한 것.
