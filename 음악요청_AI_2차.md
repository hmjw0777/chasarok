# 음악 AI 요청서 2차 — 남은 배경음악 4곡

작성 2026-12-17. 1차 4곡(village · under · battle · title)은 받아서 게임에 넣었다. 남은 4곡만 받는다.

## 사용법 (Suno)

1. Create → **Custom** 켜기 → **Instrumental** 켜기. 가사 칸은 비운다.
2. 아래 곡마다 상자 하나를 **Style of Music** 칸에 통째로 넣는다. 공통 규칙은 상자 안에 이미 들어 있다.
3. **Title**에는 파일 이름(tension · trial · dawn · sorrow)을 쓴다.
4. 두세 번 뽑아 가장 나은 것을 MP3로 받는다.
5. `chasarok/assets/bgm/<파일 이름>.mp3`로 올린다. 페이드아웃 · 음량 · 반복 이음매는 Claude가 다듬는다.

고를 때 들어 볼 것: 사람 목소리가 없는가 · 고토나 얼후 같은 일본 · 중국 악기 소리가 없는가 · 앞 30초에 분위기가 잡히는가.

---

## ⑤ tension.mp3 — 미니게임 (추격 · 잠입 · 수색 · 줄다리기)

조용해야 한다. 게임 소리와 박자를 가리면 안 된다.

```
Instrumental, no vocals. Traditional Korean gugak, Joseon-era Jeju. Korean instruments only, no Japanese or Chinese instruments, no synths, no western drums.
Minimal suspense underscore for a puzzle mini-game. Low geomungo drone, soft buk heartbeat once every two seconds, occasional single gayageum plucks and quiet daegeum breaths.
Gyemyeonjo mode, slow and steady, no melody that draws attention, no build-up, no climax, quiet throughout. About 2 minutes, loopable, no fade-out.
```

## ⑥ trial.mp3 — 대질 심문 · 판결

관아 대청에서 죄를 가리는 장면. 무겁고 엄숙하다.

```
Instrumental, no vocals. Traditional Korean court music (jeongak), like Sujecheon. Korean instruments only, no Japanese or Chinese instruments, no synths, no western drums.
Very slow and solemn. Piri and daegeum in unison holding long notes, haegeum underneath. Heavy buk strokes and a jing at the start of each phrase, bak clapper now and then.
A magistrate's court passing judgment: grave, formal, tense but dignified. Steady mood, no climax. About 2 minutes, loopable, no fade-out.
```

## ⑦ dawn.mp3 — 참 엔딩

저승 사건을 다 풀고 돌아온 아침. 밝지만 조금 아릿하다. 크레딧 앞에 흐른다.

```
Instrumental, no vocals. Traditional Korean gugak, Joseon-era Jeju. Korean instruments only, no Japanese or Chinese instruments, no synths, no western drums.
Pyeongjo mode, slow and bright. Daegeum melody rising like sunrise over the sea, gayageum arpeggios underneath, a soft janggu in slow jungmori later.
Peace and relief after a long journey to the underworld and back. Hopeful and warm, a little bittersweet. About 2 minutes, loopable, no fade-out.
```

## ⑧ sorrow.mp3 — 그 밖의 엔딩 · 옛이야기 (과양생이 사건의 과거)

억울한 죽음과 뒤늦은 후회. 이야기꾼이 옛일을 들려주듯.

```
Instrumental, no vocals. Traditional Korean gugak, Joseon-era Jeju. Korean instruments only, no Japanese or Chinese instruments, no synths, no western drums.
Gyemyeonjo mode, very slow jinyangjo, sanjo style. Solo gayageum with deep nonghyeon bending and vibrato, a haegeum joining softly later, a very soft buk now and then.
Grief and regret, an old sad tale being told. Quiet and intimate, no climax. About 2 minutes, loopable, no fade-out.
```

---

## 받은 뒤

- 한 곡만 먼저 올려도 된다. 올린 곡은 바로 그 곡으로 바뀌고, 없는 곡은 지금처럼 저승 · 타이틀 곡으로 대신 나온다.
- 약관: 무료 요금제 곡의 사용 범위는 Suno 약관을 확인한다. 크레딧에 "음악: Suno로 생성"을 적는다.
