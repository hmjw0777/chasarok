# 음악 AI 요청서 4차 — 트레일러 음악 1 · 효과음 2 (Suno, Claude in Chrome용)

작성 2026-12-22. 작성자: "조왕의 불씨에 사용하는 소리를 좀 더 불타는 소리를 살리고 싶음. suno에게 요청하면서 이것도 받아오자."

> **상태: 모두 받아 넣었고 작성자가 확정했다 (12-22, 하나에 두 개씩 여섯 개).** ① 곡은 `trailer_1` 을 골라 트레일러에 썼다 · ② 불씨는 두 개를 겹쳐 `assets/sfx/fire.mp3`(불이 번질 때) · `ember.mp3`(컷인이 뜰 때)로 다듬었다 · ③ 오랏줄은 첫째 것을 `rope.mp3` 로 넣었다. 받은 원본은 올리지 않는다.

## 무엇을, 왜

| 번호 | 받을 것 | 쓰는 곳 | 왜 |
|---|---|---|---|
| ① | `trailer` (곡) | 30초 트레일러 | 처음에 낮게 깔리고, 북이 몰아치다, 뚝 멈추고, 징 한 번으로 끝나는 곡이 없다 |
| ② | `fire` (효과음) | 기술 '조왕의 불씨'(불이 붙고 번질 때) · 트레일러 컷인 | 지금은 짧은 바람 소리(합성)뿐이라 불타는 느낌이 없다 |
| ③ | `rope` (효과음) | 트레일러 컷인 · 기술 '오랏줄 던지기' | 줄이 허공을 가르고 팽팽해지는 소리가 합성이라 약하다 |

- 북 · 징 · 꽹과리는 3차에서 받은 소리를 다시 쓴다. 새로 받지 않는다.
- ②③은 Suno의 **Sounds**(효과음 만들기, 한 번 나는 소리 = One Shot)로 만든다. Sounds는 Pro · Premier 요금제에만 있다. 없으면 아래 명령에 적은 대로 곡 만들기로 대신한다.
- 크레딧이 모자라면 ② → ① → ③ 순서로 만든다.
- 무료 요금제에서 만든 곡은 개인 · 비상업 용도로만 쓸 수 있다 (Suno 약관, 2026-09-03 시행).

---

## Claude in Chrome에 붙여 넣을 명령

아래 상자를 통째로 복사해 Claude in Chrome에 붙여 넣는다. Suno에는 미리 로그인해 둔다.

```
suno.com 에서 게임 트레일러 음악 1곡과 효과음 2개를 만들어 줘. 나는 이미 로그인해 있어.

지킬 것:
- 결제, 요금제 변경, 계정 설정 변경은 하지 마. 크레딧이 모자라면 거기서 멈추고 어디까지 했는지 알려 줘.
- 가사는 쓰지 마. 곡은 Instrumental(연주곡)로 만들어.
- 곡을 공개(Publish)하거나 공유하지 마.

[A] 효과음 2개 (②, ③)
1. 왼쪽 메뉴에서 Create 를 연다.
2. 위쪽의 Custom(또는 Advanced) 목록을 눌러 Sounds 가 있는지 본다.
   - 있으면: Sounds 를 고르고, 종류는 One Shot 으로 한다. 설명 칸에 SOUND 문장을 붙여 넣고 Create 를 누른다.
   - 없거나 잠겨 있으면: Custom 모드에서 Instrumental 을 켜고, Style 칸에 STYLE 문장을, Exclude styles 칸에 EXCLUDE 문장을 넣고 Create 를 누른다.
3. 두 개가 다 만들어지면 두 개 모두 MP3 로 내려받는다 (… 메뉴 → Download → MP3 Audio).

② TITLE: fire
SOUND: A huge wood fire suddenly igniting with a deep whoosh, then roaring flames with loud crackling and popping dry firewood, close-up, powerful, no music, no voice
STYLE: Field recording only, no music. A huge wood fire suddenly ignites with a deep whoosh on the very first second, then roaring flames, loud crackling and popping dry firewood, close-up and powerful. No melody, no rhythm, no instruments.
EXCLUDE: vocals, melody, drums, beat, synth, ambient pads, guitar, piano, strings

③ TITLE: rope
SOUND: A thick braided rope whipping fast through the air and snapping tight with a sharp crack, close-up, dry, no music, no voice
STYLE: Field recording only, no music. A thick braided rope whips fast through the air and snaps tight with a sharp crack, repeated slowly with silence between each one, close-up, dry. No melody, no rhythm, no instruments.
EXCLUDE: vocals, melody, drums, beat, synth, ambient pads, guitar, piano, strings

[B] 트레일러 곡 (①)
4. Create 에서 Custom(또는 Advanced) 모드로 돌아와 Instrumental 을 켠다.
5. Style 칸에 STYLE 문장을, Exclude styles 칸에 EXCLUDE 문장을, Title 칸에 TITLE 을 넣는다.
6. Create 를 누르고 두 곡이 다 만들어질 때까지 기다린 뒤, 두 곡 모두 MP3 로 내려받는다.

① TITLE: trailer
STYLE: Instrumental, no vocals. Short cinematic game trailer cue in traditional Korean gugak, Korean instruments only, steady 96 BPM. Opens at once with one deep buk drum hit and a lonely haegeum line over low ajaeng drone, dark and mythic. After a few bars big buk and janggu drums enter with heavy accents and jing crashes, taepyeongso cries out, kkwaenggwari drives faster and faster into a frantic hwimori climax. Then a sudden full stop, silence, and one final jing strike ringing out alone. Tense, epic, urgent. About 1 minute.
EXCLUDE: vocals, koto, shamisen, erhu, guzheng, taiko choir, synth, EDM, dubstep, rock drums, electric guitar, orchestra, cinematic braams

다 끝나면 TITLE, 내려받은 파일 이름, 길이, Sounds 로 만들었는지 곡 만들기로 만들었는지를 표로 알려 줘.
```

---

## 받은 뒤

1. 받은 MP3를 **계정 A의 대화**에 모두 올린다. 고르지 않아도 된다. Claude가 고르고 이유를 적는다.
2. Claude(A)가 할 일
   - ① 박자를 재서 트레일러 장면을 그 박자에 맞춘다. 30초로 자르고 끝을 징으로 닫는다.
   - ② 앞의 '확 붙는 소리'와 뒤의 '타는 소리'를 잘라 `assets/sfx/fire.mp3` 로 넣는다. `js/fx.js` 의 녹음 효과음 목록에 `fire` 를 더하고, 불씨 연출(`js/battle.js`)이 이 소리를 부르게 바꾼다. 게임 안 다른 소리와 크기를 맞춘다.
   - ③ `assets/sfx/rope.mp3` 로 넣는다. 지금 이름과 같아서 목록에만 더하면 된다.
3. 작성자가 귀로 들을 것: ②에 음악 가락이 섞이지 않았는가 · ①에 사람 목소리나 일본 · 중국 악기 소리가 없는가 · 게임에서 불씨가 다른 소리보다 튀지 않는가.
