# 음악 AI 요청서 5차 — 사령의 일갈 목소리 (Suno, Claude in Chrome용)

작성 2026-12-22 · 마지막 갱신 12-22 오후. 염라대왕 2페이즈 곡과 천둥은 받아 넣었다. **남은 것은 ④ 일갈 하나다.**

작성자의 부탁
- ① ~ ③: "천둥치는 소리 나면서 등장하면 좋을 거 같고, 2페이즈 시작하면 어두워지면서 천둥이 뒤에서 계속 치고 소리도 같이 나는 식으로 … 2페이즈 전용 브금 있나 지금? 없으면 고조되는 긴장감에 어울리는 느낌의 브금 넣으면 좋을 듯."
- ④⑤: "사령의 일갈이랑 적패지에도 효과음 개선해두는 게 좋을 거 같음." → "현재 효과음에서 … 넣을만한 효과음 있으면 적절하게 재사용 해도 좋을 듯 함. 만약 마땅치 않고 퀄리티가 떨어져 보인다면 새로 만드는 걸로 가자."

## 지금 게임에 든 소리

| 번호 | 파일 | 상태 |
|---|---|---|
| ① 2페이즈 곡 | `boss2` | **받음.** 두 곡 가운데 두 번째(`14e1fcc9`)를 쓴다. 1페이즈 곡이 1분에 150박인데 첫 번째 곡은 140박이라 본모습을 드러내는 순간 오히려 느려진다. 두 번째는 154박이다. 96.6초(248박)가 이음매 없이 되풀이된다 |
| ② 가까운 천둥 | `thunder` · `thunder2` · `thunder3` | **받음.** 받은 둘을 모두 쓴다. 첫 파일에 벼락이 두 번 들어 있어 셋으로 나눴다. 돌아가며 난다 |
| ③ 먼 천둥 | `thunder_far` · `thunder_far2` | **받음.** 받은 둘을 모두 쓴다. 번갈아 난다 |
| ④ 사령의 일갈 | `shout_in`(컷인) · `shout`(터질 때) | **재사용.** 낮춘 벼락 · 북 · 타격 · 징에 동굴 메아리를 더했다. 터지는 파동으로는 맞지만 **사람 목소리가 없다.** 이름이 '일갈'(한 번 크게 꾸짖는 소리)이라 이것만 새로 만든다 |
| ⑤ 적패지 | `seal_open`(컷인) · `seal`(고리가 조일 때) | **재사용으로 끝낸다.** 오랏줄 휘두르는 소리 → 타격 · 북 · 꽹과리 · 징. 종이가 바스락거리는 소리 하나만 합성이다(가진 소리에 종이가 없다) |

---

## ④ Claude in Chrome에 붙여 넣을 명령

아래 상자를 통째로 복사해 Claude in Chrome에 붙여 넣는다. Suno에는 미리 로그인해 둔다.

```
suno.com 에서 게임 효과음 1개를 만들어 줘. 나는 이미 로그인해 있어.

지킬 것:
- 결제, 요금제 변경, 계정 설정 변경은 하지 마. 크레딧이 모자라면 거기서 멈추고 알려 줘.
- 공개(Publish)하거나 공유하지 마.

1. 왼쪽 메뉴에서 Create 를 열고, 위쪽의 Custom(또는 Advanced) 목록을 눌러 Sounds 가 있는지 본다.
   - 있으면: Sounds 를 고르고, 종류는 One Shot 으로 한다. 설명 칸에 SOUND 문장을 붙여 넣고 Create 를 누른다.
   - 없거나 잠겨 있으면: Custom 모드에서 Instrumental 을 끄고, Style 칸에 STYLE 문장을, Exclude styles 칸에 EXCLUDE 문장을, Lyrics 칸에 LYRICS 문장을 넣고 Create 를 누른다.
2. 결과가 두 개 나온다. 두 개가 다 만들어지면 두 개 모두 MP3 로 내려받는다 (… 메뉴 → Download → MP3 Audio).
3. 같은 문장으로 한 번만 더 만들어 두 개를 더 내려받는다. 모두 네 개다.

TITLE: shout
SOUND: One thunderous battle roar, a deep male voice shouting a single HAH with dozens of ghostly voices roaring behind it, full force on the very first instant, a low shockwave, then a dark cavern echo fading for two seconds, no words, no music
STYLE: Sound effect only, no music, no melody, no rhythm. One thunderous battle roar, a deep male voice with dozens of ghostly voices roaring behind it, full force on the very first second, a low shockwave, dark cavern echo, then silence.
LYRICS: Haaaaah!
EXCLUDE: singing, melody, choir, drums, beat, synth, ambient pads, guitar, piano, strings

다 끝나면 내려받은 파일 이름, 길이, Sounds 로 만들었는지 곡 만들기로 만들었는지를 표로 알려 줘.
```

## 받은 뒤

1. 받은 MP3를 대화에 모두 올린다. 고르지 않아도 된다. Claude가 고르고 이유를 적는다.
2. Claude가 할 일: 목소리가 터지는 순간을 맨 앞에 맞추고 2초 안팎으로 다듬어, 지금의 파동 소리 위에 얹어 `assets/sfx/shout.mp3` 를 바꾼다. 컷인의 `shout_in.mp3` 는 그대로 둔다. 코드는 고치지 않는다.
3. 작성자가 귀로 들을 것: 우습지 않고 무섭게 들리는가.

---

## ⑤ 적패지도 새로 만들고 싶을 때만

지금 소리를 들어 보고 마음에 들지 않으면, 위 명령에서 `TITLE` 부터 `EXCLUDE` 까지를 아래로 바꿔 붙여 넣는다. `LYRICS` 는 없고, 곡 만들기로 할 때는 Instrumental 을 켠다.

```
TITLE: redseal
SOUND: An old paper scroll snaps open with a dry crackling rustle for half a second, then one massive iron seal slams down with a deep heavy thud and iron shackles lock tight, followed by a low bronze gong resonance fading for two seconds, no voice, no music
STYLE: Sound effects only, no music. An old paper scroll snaps open with a dry crackling rustle, then one massive iron seal slams down with a deep heavy thud, iron shackles lock tight, a low bronze gong resonance, then silence before the next one. No melody, no rhythm.
EXCLUDE: vocals, melody, beat, synth, ambient pads, guitar, piano, strings
```

받으면 둘로 나눈다. 종이가 펼쳐지는 앞부분은 `seal_open.mp3`, 도장과 족쇄는 `seal.mp3`. 쿵 소리가 0.37초에 오게 맞춘다(붉은 고리가 조이는 순간).
