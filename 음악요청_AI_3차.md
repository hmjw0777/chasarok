# 음악 AI 요청서 3차 — 새 곡 2 · 효과음 재료 3 (Suno, Claude in Chrome용)

작성 2026-12-21. 작성자: "추가로 필요한 효과음이나 음악 있으면 suno를 통해서 만들 예정. 요청은 claude in chrome 사용."

> **상태: 요청 전.** 코드는 이미 준비했다. 파일이 없으면 지금 소리로 대신 나온다.
> - 곡: `boss` → 지금 `battle`, `trickster` → 지금 `village`
> - 효과음: `assets/sfx/<이름>.mp3`가 없으면 코드로 합성한 소리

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
