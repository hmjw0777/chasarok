# 음악 AI 요청서 — 차사록 배경음악 8곡

작성 2026-12-17. 코드로 만든 배경음악이 기대에 못 미쳐, 음악 생성 AI로 곡을 받는다.

## 0. 어느 AI를 쓰나

| 순위 | 도구 | 장점 | 주의 |
|---|---|---|---|
| 1 | **Suno** | 국악 악기(가야금 · 대금 · 장구) 표현이 가장 자연스럽다. 연주곡(Instrumental) 설정이 있다. | 무료 요금제 곡은 비상업 용도만 허용된 것으로 안다. 시연 · 과제는 비상업이지만, **쓰기 전에 지금 약관을 확인**한다. |
| 2 | **Google Lyria** (AI Studio · Gemini 앱) | 작성자가 이미 쓰는 구글 도구다. | 국악 표현은 Suno보다 약할 수 있다. 결과물 사용 조건을 확인한다. |

- 약관과 요금은 자주 바뀐다. 위 내용은 Claude가 최신 약관을 확인하지 못한 상태다(UNKNOWN).
- 크레딧에 "음악: Suno로 생성" 처럼 도구 이름을 적는다.

## 1. 진행 순서

1. 아래 공통 규칙과 곡별 요청을 **이어 붙여** 넣는다.
2. 연주곡(Instrumental) 설정을 켠다. 가사 칸은 비운다.
3. 곡마다 두세 번 뽑아, 가장 나은 것을 고른다.
4. **먼저 4곡**을 받는다: 마을 → 저승 → 전투 → 타이틀. 플레이 시간 대부분이 이 넷이다.
5. 받은 mp3를 그대로 주면 된다. 이름 붙이기 · 음량 맞추기 · 반복 이음매 다듬기는 Claude가 한다.
6. 파일은 `chasarok/assets/bgm/<이름>.mp3`에 들어간다. 없는 곡은 지금의 합성 연주로 대신 나온다.

## 2. 공통 규칙 (모든 곡 앞에 붙임)

```
Instrumental only, no vocals, no singing, no humming, no spoken words.
Traditional Korean music (gugak) for a narrative adventure game set in Joseon-era Jeju Island.
Korean instruments only: gayageum, geomungo, daegeum, piri, haegeum, janggu, buk, jing, kkwaenggwari.
Not Japanese (no koto, no shamisen, no shakuhachi), not Chinese (no erhu, no guzheng, no pipa).
No synthesizers, no EDM drums, no electric guitar, no orchestral strings.
Background music for a game: steady mood, no big climax, no sudden loud hits, no fade-out ending.
Length about 2 minutes. The ending should flow back into the beginning so it can loop.
```

## 3. 곡별 요청

### ① village — 마을 · 관아 · 장터 (가장 많이 나온다)
```
Gutgeori rhythm (12/8, moderate, about 70 bpm) on janggu.
Gayageum leads a light, warm melody in pyeongjo mode, with a daegeum answering now and then.
Everyday village life, a little curious and lively, like an investigator walking through a market town.
```

### ② under — 저승길 · 저승 문 · 꽃밭
```
Very slow, almost free rhythm. A low drone underneath.
Haegeum plays long, sliding, mournful notes in gyemyeonjo mode with deep vibrato.
A soft jing rings once every 15–20 seconds. Sparse gayageum harmonics.
The road to the underworld: eerie, misty, lonely, but not horror.
```

### ③ battle — 전투
```
Fast hwimori rhythm on janggu and buk, with kkwaenggwari accents.
Gayageum and piri play a short, driving ostinato in gyemyeonjo mode.
Tense and determined, a duel of wits and strength. Keep energy steady for a turn-based battle; no climax.
```

### ④ title — 타이틀 화면
```
Slow and grand. A single deep jing opens.
Daegeum plays a long, solemn melody in gyemyeonjo mode with rich breath sound and vibrato.
Low gayageum plucks underneath. Mysterious and dignified, the opening of an old legend.
```

### ⑤ tension — 미니게임 (추격 · 잠입 · 수색)
```
Minimal and quiet so the player can concentrate.
A low drone and a soft janggu heartbeat (one stroke every 2 seconds).
Occasional single gayageum notes. Suspenseful, holding breath. No melody that draws attention.
```

### ⑥ trial — 대질 심문 · 판결
```
Slow and solemn, court music in the style of jeongak (like Sujecheon).
Piri and daegeum in unison, long held notes. Heavy buk strokes and jing at the start of each phrase.
A royal court passing judgment: grave, formal, heavy.
```

### ⑦ dawn — 참 엔딩
```
Pyeongjo mode, slow and bright.
Daegeum melody rising like sunrise over the sea; gayageum arpeggios underneath. No drums.
Peaceful relief after a long journey; hopeful and warm, a little bittersweet.
```

### ⑧ sorrow — 그 밖의 엔딩 · 옛이야기
```
Gyemyeonjo mode, very slow, sanjo-style jinyangjo.
Solo gayageum with deep nonghyeon (bending and vibrato), a haegeum joining softly later.
Grief and regret, an old sad tale being told. No drums except a very soft buk now and then.
```

## 4. 받은 뒤 확인할 것

- 사람 목소리가 섞이지 않았는가.
- 일본 · 중국 악기 소리가 나지 않는가 (특히 고토 · 얼후).
- 끝에서 처음으로 이어 들었을 때 크게 끊기지 않는가 (Claude가 다듬을 수 있다).
