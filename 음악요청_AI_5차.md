# 음악 AI 요청서 5차 — 염라대왕 2페이즈 곡 1 · 천둥 효과음 2 · 기술 효과음 2 (Suno, Claude in Chrome용)

작성 2026-12-22. 작성자: "천둥치는 소리 나면서 등장하면 좋을 거 같고, 2페이즈 시작하면 어두워지면서 천둥이 뒤에서 계속 치고 소리도 같이 나는 식으로 긴장감 올리면 더 좋을 듯 함. 2페이즈 전용 브금 있나 지금? 없으면 고조되는 긴장감에 어울리는 느낌의 브금 넣으면 좋을 듯."

같은 날 오후에 ④⑤를 더했다. 작성자: "사령의 일갈이랑 적패지에도 효과음 개선해두는 게 좋을 거 같음."

> **상태: 아직 받지 않았다. 급하지 않다.** 게임에는 이미 아래의 임시 소리가 들어 있어 그대로 두어도 된다. 받으면 같은 이름으로 바꿔 끼운다.
>
> - 곡 `boss2`: 작성자가 Suno로 만든 트레일러 곡(`trailer_1`)의 몰아치는 대목을 이어 붙인 80초. 그 전에는 2페이즈 전용 곡이 없었고 1 · 2페이즈가 같은 곡(`boss`)이었다.
> - 천둥 `thunder` · `thunder2` · `thunder_far`: Claude가 계산으로 만든 합성 소리.
> - 일갈 `shout_in`(컷인에서 기를 모을 때) · `shout`(터질 때), 적패지 `seal_open`(소환장이 펼쳐질 때) · `seal`(고리가 조일 때): 작성자가 Suno로 받은 북 · 징 · 타격 · 꽹과리 소리의 높낮이를 바꿔 겹치고, Claude가 만든 바람 · 종이 소리를 더했다. **일갈에 사람 목소리는 아직 없다.**
>
> ①~③을 이미 받았으면 아래 명령에서 그 번호를 지우고 붙여 넣는다.

## 무엇을, 왜

| 번호 | 받을 것 | 쓰는 곳 | 왜 |
|---|---|---|---|
| ① | `boss2` (곡) | 염라대왕 2페이즈. 본모습을 드러내는 순간부터 전투가 끝날 때까지 | 80초가 되풀이되어 오래 싸우면 같은 대목이 들린다. 트레일러와도 같은 가락이다 |
| ② | `thunder` (효과음) | 번쩍일 때의 가까운 천둥 (등장 연출 · 본모습 · 강공격 · 4장 관아). 받은 둘을 `thunder` · `thunder2` 로 번갈아 쓴다 | 합성 소리다 |
| ③ | `thunder_far` (효과음) | 전투 뒤에서 이어지는 먼 천둥 · 등장 연출의 첫소리 | 합성 소리다 |
| ④ | `shout` (효과음) | 사령의 일갈. 소리와 함께 파동이 퍼지고 적이 모두 움츠러든다 | 이름은 '일갈'인데 목소리가 없다. 계산으로 만든 목소리는 사람처럼 들리지 않아 뺐다 |
| ⑤ | `redseal` (효과음) | 적패지. 앞부분(종이가 펼쳐짐)은 컷인에, 뒷부분(도장 · 족쇄)은 붉은 고리가 조이는 순간에 쓴다 | 종이 소리가 합성이고, 조이는 소리는 북 · 징을 겹친 것이다 |

- ②~⑤는 Suno의 **Sounds**(효과음 만들기, 한 번 나는 소리 = One Shot)로 만든다. Sounds는 Pro · Premier 요금제에만 있다. 없으면 아래 명령에 적은 대로 곡 만들기로 대신한다.
- 크레딧이 모자라면 ④ → ② → ① → ⑤ → ③ 순서로 만든다. 지금 임시 소리가 아쉬운 순서다.

---

## Claude in Chrome에 붙여 넣을 명령

아래 상자를 통째로 복사해 Claude in Chrome에 붙여 넣는다. Suno에는 미리 로그인해 둔다.

```
suno.com 에서 게임 보스전 음악 1곡과 효과음 4개를 만들어 줘. 나는 이미 로그인해 있어.

지킬 것:
- 결제, 요금제 변경, 계정 설정 변경은 하지 마. 크레딧이 모자라면 거기서 멈추고 어디까지 했는지 알려 줘. 다 만들 만큼 없으면 ④ → ② → ① → ⑤ → ③ 순서로 만들어.
- 가사는 쓰지 마. 곡은 Instrumental(연주곡)로 만들어. (④를 곡 만들기로 할 때만 예외야. 아래에 적어 두었어.)
- 곡을 공개(Publish)하거나 공유하지 마.

[A] 보스전 곡 (①)
1. 왼쪽 메뉴에서 Create 를 열고 Custom(또는 Advanced) 모드에서 Instrumental 을 켠다.
2. Style 칸에 STYLE 문장을, Exclude styles 칸에 EXCLUDE 문장을, Title 칸에 TITLE 을 넣는다.
3. Create 를 누르고 두 곡이 다 만들어질 때까지 기다린 뒤, 두 곡 모두 MP3 로 내려받는다 (… 메뉴 → Download → MP3 Audio).

① TITLE: boss2
STYLE: Instrumental, no vocals. Traditional Korean gugak, Korean instruments only. Second phase of the final boss battle: the King of the Underworld reveals his true form in a thunderstorm. Starts at full force on the very first beat with a jing crash and huge buk drum hits. Relentless hwimori rhythm, faster and heavier than a normal battle, kkwaenggwari hammering, janggu rolling, taepyeongso crying in its highest register, ajaeng tremolo and low geomungo climbing step by step so the tension keeps rising and never resolves. Gyemyeonjo mode, desperate, majestic, terrifying. About 2 minutes, loopable, no quiet intro, no breakdown, no fade-out.
EXCLUDE: vocals, koto, shamisen, erhu, guzheng, taiko choir, synth, EDM, dubstep, rock drums, electric guitar, orchestra, cinematic braams, slow intro

[B] 효과음 4개 (②, ③, ④, ⑤)
4. 위쪽의 Custom(또는 Advanced) 목록을 눌러 Sounds 가 있는지 본다.
   - 있으면: Sounds 를 고르고, 종류는 One Shot 으로 한다. 설명 칸에 SOUND 문장을 붙여 넣고 Create 를 누른다.
   - 없거나 잠겨 있으면: Custom 모드에서 Instrumental 을 켜고, Style 칸에 STYLE 문장을, Exclude styles 칸에 EXCLUDE 문장을 넣고 Create 를 누른다. ④만은 Instrumental 을 끄고 Lyrics 칸에 LYRICS 문장도 넣는다.
5. 하나를 만들 때마다 결과가 두 개 나온다. 두 개가 다 만들어지면 두 개 모두 MP3 로 내려받는다.

② TITLE: thunder
SOUND: One huge lightning strike very close by, a sharp tearing crack on the very first instant, then a deep heavy thunder boom rolling away for four seconds, outdoors, no rain, no music, no voice
STYLE: Field recording only, no music. One huge lightning strike very close by, a sharp tearing crack on the very first second, then a deep heavy thunder boom rolling away, then silence before the next strike. No rain, no melody, no rhythm, no instruments.
EXCLUDE: vocals, melody, drums, beat, synth, ambient pads, guitar, piano, strings, rain

③ TITLE: thunder_far
SOUND: Distant thunder rumbling low behind mountains for five seconds, deep, muffled, uneven, slowly fading, no sharp crack, no rain, no music, no voice
STYLE: Field recording only, no music. Distant thunder rumbling low behind mountains, deep, muffled and uneven, slowly fading, long silence between each rumble. No sharp crack, no rain, no melody, no rhythm, no instruments.
EXCLUDE: vocals, melody, drums, beat, synth, ambient pads, guitar, piano, strings, rain

④ TITLE: shout
SOUND: One thunderous battle roar, a deep male voice shouting a single HAH with dozens of ghostly voices roaring behind it, full force on the very first instant, a low shockwave, then a dark cavern echo fading for two seconds, no words, no music
STYLE: Sound effect only, no music, no melody, no rhythm. One thunderous battle roar, a deep male voice with dozens of ghostly voices roaring behind it, full force on the very first second, a low shockwave, dark cavern echo, then silence.
LYRICS: Haaaaah!
EXCLUDE: singing, melody, choir, drums, beat, synth, ambient pads, guitar, piano, strings

⑤ TITLE: redseal
SOUND: An old paper scroll snaps open with a dry crackling rustle for half a second, then one massive iron seal slams down with a deep heavy thud and iron shackles lock tight, followed by a low bronze gong resonance fading for two seconds, no voice, no music
STYLE: Sound effects only, no music. An old paper scroll snaps open with a dry crackling rustle, then one massive iron seal slams down with a deep heavy thud, iron shackles lock tight, a low bronze gong resonance, then silence before the next one. No melody, no rhythm.
EXCLUDE: vocals, melody, beat, synth, ambient pads, guitar, piano, strings

다 끝나면 TITLE, 내려받은 파일 이름, 길이, Sounds 로 만들었는지 곡 만들기로 만들었는지를 표로 알려 줘.
```

---

## 받은 뒤

1. 받은 MP3를 대화에 모두 올린다. 고르지 않아도 된다. Claude가 고르고 이유를 적는다.
2. Claude가 할 일
   - ① 되풀이할 대목을 고르고 이음매 · 크기를 맞춰 `assets/bgm/boss2.mp3` 와 휴대폰용 `assets/bgm/m/boss2.mp3` 를 바꾼다. 첫소리가 본모습을 드러내는 번쩍임과 동시에 나야 하므로 앞의 빈 곳은 잘라 낸다.
   - ②③ 앞의 빈 곳을 자르고 5초 안팎으로 다듬어 `assets/sfx/thunder.mp3` · `thunder2.mp3` · `thunder_far.mp3` 를 바꾼다. 이름이 같아 코드는 고치지 않는다.
   - ④ 목소리가 터지는 순간을 맨 앞에 맞추고 2초 안팎으로 다듬어 `assets/sfx/shout.mp3` 를 바꾼다. 컷인의 `shout_in.mp3` 는 그대로 둔다.
   - ⑤ 둘로 나눈다. 종이가 펼쳐지는 앞부분은 `assets/sfx/seal_open.mp3`, 도장과 족쇄는 `assets/sfx/seal.mp3`. 쿵 소리가 0.37초에 오게 맞춘다(붉은 고리가 조이는 순간).
3. 작성자가 귀로 들을 것: ①에 사람 목소리나 일본 · 중국 악기 소리가 없는가 · 뒤에서 이어지는 천둥이 곡을 덮거나 귀에 거슬리지 않는가 · ④가 우습지 않고 무섭게 들리는가.
