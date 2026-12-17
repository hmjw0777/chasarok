# 데이터 형식 안내 (차사록)

게임의 모든 이야기와 수치는 이 폴더의 JSON 파일에 있다. 엔진(3일차 이후의 `js/`)은 이 형식을 읽어 실행한다.
이야기를 고칠 때는 코드를 건드리지 말고 이 파일들만 고친다.

| 파일 | 내용 |
|---|---|
| `scenes.json` | 모든 장면, 대사, 선택지 |
| `clues.json` | 단서 11개 |
| `enemies.json` | 적 7종과 행동 패턴 |
| `endings.json` | 엔딩 4종 |
| `config.json` | 시작 수치, 전투 공식, 기술, 부적, 초상 경로 |

### 확장 파일 (분량 연장용)
`config.json`의 `"extensions": ["data/ext_a2_husband.json"]`처럼 파일을 추가하면, 그 파일 안의
`scenes` / `clues` / `enemies` / `endings`가 본편에 합쳐진다 (같은 ID면 확장 파일이 덮어쓴다).
본편 장면을 고쳐 연결하고 싶을 때도 그 장면을 확장 파일에 같은 ID로 다시 쓰면 된다.

```json
{ "scenes": { "ch1_husband": { ... } }, "clues": { "C12": { ... } } }
```

> JSON 안의 대사에는 큰따옴표(")를 쓰지 않는다. 대사 속 인용은 ‘ ’ 또는 “ ”를 쓴다.

---

## 1. 장면 (`scenes.json`)

`scenes.json`은 `{ "start": "첫 장면 ID", "scenes": { "장면ID": {...}, ... } }` 형태다.

### 공통 필드

| 필드 | 설명 |
|---|---|
| `type` | `story`(기본, 생략 가능) / `hub` / `battle` / `trial` / `router` / `ending` |
| `chapter` | 화면 위에 표시할 장 이름 |
| `bg` | 배경 이미지 이름 (예: `bg_gwanah` → `assets/bg/bg_gwanah.png`). 이미지 폴더는 이름 앞부분으로 정한다: `bg_`→`assets/bg/`, `char_`→`assets/char/`, `enemy_`→`assets/enemy/`, `end_`→`assets/ending/`, `mg_`→`assets/mg/`, `fx_`→`assets/fx/` |
| `onEnter` | 장면에 들어올 때 적용할 효과 (아래 3. 효과) |
| `lines` | 대사 배열. 클릭할 때마다 한 줄씩 넘어간다 |
| `choices` | 선택지 배열. 마지막 대사 뒤에 표시 |
| `chooser` | 선택지를 고르는 사람이 강림이 아닐 때 그 인물 이름 (예: 서장의 `"맏이"`). 선택지가 뜰 때 그 초상을 띄운다 |
| `boons` | (미니게임) 앞에서 받은 도움 컷인. `[{ "if": {조건}, "who": "인물", "line": "그 인물 말투의 한마디", "effect": "달라지는 점", "mark": "門"(초상이 없을 때) }]`. 시작을 누르면 조건을 채운 것만 차례로 나온다 (다시 하기 때는 안 나옴) |
| `next` | 선택지가 없을 때 다음 장면 |

### 대사 (`lines`의 한 줄)

```json
{ "speaker": "원님", "text": "사흘을 주마." }
{ "text": "나레이션은 speaker를 생략한다." }
{ "speaker": "원님", "text": "단서가 많구나.", "if": { "clue": "C04" } }
```
- `speaker`가 있으면 `config.json`의 `portraits`에서 초상을 찾아 표시한다.
- `if`가 있으면 조건이 맞을 때만 그 줄을 보여 준다.

### 선택지

```json
{
  "text": "은그릇을 자세히 살핀다",
  "if": { "notClue": "C04" },
  "check": { "stat": "wis", "dc": 11 },
  "success": { "effects": { "clue": "C04" }, "next": "ch1_house_bowl_ok" },
  "fail": { "next": "ch1_house_bowl_fail" }
}
```
- `check`가 있으면 엔진이 선택지 뒤에 `[지혜 11]`처럼 자동으로 표시한다.
- 판정: `d10(1~10) + 능력치 ≥ dc` 이면 성공. 결과 숫자를 화면에 보여 준다.
- `check`가 없으면 `effects`를 적용하고 `next`로 간다.
- `if` 조건이 맞지 않는 선택지는 표시하지 않는다.

### 수사 허브 (`type: "hub"`)

```json
{
  "type": "hub", "ap": 4,
  "locations": [ { "id": "house", "name": "과양생이의 집", "desc": "...", "next": "ch1_house" } ],
  "exitText": "관아로 돌아간다", "exit": "ch1_ambush"
}
```
- 처음 들어올 때만 행동력을 `ap`로 채운다. 장소에 들어가면 행동력 −1, 한 번 간 장소는 다시 고를 수 없다.
- 장소 장면들은 끝에 `"next": "ch1_hub"`로 허브에 돌아온다 (이때 `lines`는 다시 보여 주지 않는다).
- 행동력이 0이 되거나 `exitText`를 누르면 `exit`로 간다.

### 전투 (`type: "battle"`)

```json
{
  "type": "battle", "enemies": ["thug_big", "thug_small"],
  "win": "ch1_ambush_win", "lose": "retry",
  "mods": [ { "if": { "flag": "ambush" }, "playerFirst": true, "dignity": -25 } ]
}
```
- `lose: "retry"`: 패배하면 ‘다시 싸운다(체력 회복)’ / ‘타이틀로’ 를 고르게 한다.
- `mods`: 조건이 맞으면 전투 시작 조건을 바꾼다. `playerFirst`(선공), `dignity`(보스 위엄 증감), `capture`(포박 게이지 시작값), `enemyHp`(적 체력 증감 비율, 예: -0.2).
- 설득으로 끝난 전투도 `win`으로 간다 (`flag: "persuaded_<장면ID>"` 가 자동으로 붙음).
- 이기면 적마다 `enemies.json`의 `xp`(수련치)와 `coin`(엽전)을 받는다. 설득으로 끝내면 엽전은 없다.
- `practice: true`: 연습 대련. 져도 ‘대련을 마친다’로 `lose`에 갈 수 있고, 이기면 `flag: "drill_won"`.
- `tutorial`: 라운드마다 보여 줄 안내 배열. `{ "only": ["attack"], "text": "..." }` — `only`에 없는 명령은 잠긴다(`null`이면 모두 허용). 마지막 항목은 그 뒤 라운드에도 계속 쓰인다. 명령 이름: `attack` `skill` `defend` `item` `persuade`.
- 공격 연출은 `js/battlefx.js`가 그린다(기본 공격 먹 획, 오랏줄, 조왕의 불씨, 적패지, 일갈, 부적, 적의 예비 동작과 타격). 적의 타격 모양은 `enemies.json`의 `kind`로 정한다: `human` 둔탁한 먹 튀김, `ghost` 할퀸 자국, `beast` 쪼기, `god` 큰 붓 획.
- 전투 연출 그림: `assets/fx/`의 투명 webp(없으면 png)를 `config.json`의 `fxTextures`에 이름을 적어 쓴다 — `fx_slash` 먹 베기 · `fx_splat` 먹물 튀김 · `fx_rope_line` / `fx_rope_coil` 오랏줄 · `fx_talisman` 퇴마 부적 · `fx_redseal` 적패지 · `fx_flame` 불기둥 · `fx_flame_wave` 바닥 불길 · `fx_shout` 일갈 파동 · `fx_spark` 금빛 불티 · `fx_claw` 손톱 자국 · `fx_mist` 저주 안개. 원본에서 만들기: `tools/cut-fx.py`(먹 · 불빛), `tools/cut-white.py`(채색). 적지 않은 그림은 코드로 그린 모양을 쓴다.

### 출전 준비 (`type: "prep"`)

```json
{ "type": "prep", "market": true, "lines": ["..."], "next": "ch2_jowang" }
```
- `lines`를 보여 준 뒤 준비 화면을 연다. 수련(수련치로 능력치 +1, 기술 등급 강화)은 항상, 장터(엽전으로 부적·장비 구입)는 `market: true`일 때만.
- 가격과 효과는 `config.json`의 `growth`, `market`, `gear`에서 바꾼다.
  - 능력치 +1 비용 = 현재 수치 (5→6은 수련치 5).
  - 기술 2등급 4, 3등급 7. 등급마다 효과 +35%, 3등급이면 기력 −1.
  - 판정에 성공할 때마다 수련치 +1.

### 심문 (`type: "trial"`)

```json
{
  "type": "trial", "trust": 3, "win": "ch4_verdict", "lose": "ending_fail",
  "rounds": [
    { "speaker": "과양생이 처", "statement": "...", "correct": ["C07", "C11"],
      "hint": "...", "success": ["..."], "fail": ["..."] }
  ]
}
```
- 진술 → ‘증거 제시’ → 단서 수첩에서 하나 고르기. `correct`에 있는 단서면 성공.
- 틀리면 신뢰도 −1, 0이 되면 `lose`. 지혜 7 이상이면 라운드마다 ‘힌트’ 버튼.
- `success`, `fail`은 그 결과로 보여 줄 대사 배열이다 (문자열이면 나레이션, 객체면 대사 한 줄).
- **모순 짚기**: 라운드에 `phrases`가 있으면 먼저 거짓 구절을 짚어야 증거를 낼 수 있다.
  - `phrases: [{ "text": "...", "lie": true }]` — `lie`는 `true` 또는 조건(`{ "any": [{ "clue": "C12" }] }`: 그 단서가 있을 때만 거짓으로 인정).
  - 틀린 구절을 짚으면 신뢰도 −1 (`wrong` 또는 라운드의 `wrongPhrase` 대사).
  - `timer: 15`: 구절을 짚는 데 제한 시간(초). 넘기면 신뢰도 −1 (`timeoutText`).
  - 심문 장면의 `sharp: { effects, lines }`: 모든 라운드를 한 번도 틀리지 않고 끝내면 적용.

### 미니게임 (`type: "minigame"`)

```json
{
  "type": "minigame", "game": "search", "params": { "time": 60, "spots": [ ... ] },
  "lines": ["게임 전에 보여 줄 대사"],
  "results": {
    "great": { "effects": { "flag": "..." }, "lines": ["..."], "next": "..." },
    "good":  { "next": "..." },
    "fail":  { "next": "..." }
  },
  "gradeText": { "great": "결과 카드 문구", "good": "...", "fail": "..." },
  "skipEffects": { "clue": "C04" }, "noRetry": true, "noResultCard": true
}
```
- 흐름: `lines` → 안내 카드(조작법, ‘쉽게’ 설정, 건너뛰기) → 게임 → 결과 카드 → `results[등급]`의 효과·대사 → `next`.
- 등급은 `great`(대성공) / `good`(성공) / `fail`(실패). 실패하면 한 번 다시 할 수 있고, 다시 한 결과는 `good`까지만 인정한다 (`noRetry`면 다시 하기 없음, `noSkip`이면 안내 카드에 건너뛰기 단추가 없음).
- 건너뛰기는 언제나 `good`으로 처리하고 `skipEffects`를 준다 (게임 안에서 얻는 단서 등). 지난 회차에 `good` 이상을 받았으면 안내 카드에 그렇게 표시한다.
- Esc 로 멈춘다. ‘미니게임 쉽게’는 판정 폭과 여유 시간을 넓힌다 (회차를 넘어 기억).
- `game` 종류와 쓰는 `params`:

| game | 장면 | params |
|---|---|---|
| `bell` | 새벽 종 따라 치기 | (없음, 장단은 `js/mg/bell.js`) |
| `search` | 대청 수색 | `time`, `bg`, `spots: [{ id, name, x, y(%), key, suspicious, text, effects }]` |
| `stealth` | 옥단 미행 | (지도는 `js/mg/stealth.js`) |
| `yut` | 주막 윷놀이 | (없음) |
| `forks` | 일흔여덟 갈래 길 | `forks`(갈림길 수), `damage`(틀릴 때 체력) · 규칙은 플래그 `jowang_blessed` `munjeon_guide` `wife_bond` |
| `registry` | 장적 찾기 | (없음) · 단서 `C07`/`C13`이면 연도, `C04`면 문양을 알려 준다 |
| `flowers` | 서천꽃 | `mode: "learn"`(꽃밭) 또는 `"place"`(결말, 플래그 `know_flowers`가 없으면 순서를 알려 줌) |
| `ambush` | 행차 매복 | `hintIf`: 조건이 맞으면 교대 시간 막대를 보여 준다 |
| `tug` | 마지막 포박 | (없음) |
| `chase` | 지붕 위 추격 | (없음) |

- 수사 허브 장소에 `"free": true, "limit": 2`를 주면 행동력을 쓰지 않고 `limit`번까지 할 수 있다 (예: 주막 윷판).

### 분기 (`type: "router"`)

```json
{ "type": "router", "routes": [ { "if": { "flag": "tampered" }, "next": "ending_dark" }, { "next": "ch5_flowers" } ] }
```
- 위에서부터 조건을 검사해 처음 맞는 곳으로 간다. `if`가 없으면 기본값.

### 엔딩 (`type: "ending"`)
- `endingId`(endings.json의 키)를 가지고, `lines`를 보여 준 뒤 엔딩 화면과 도감 등록, 크레딧으로 간다.
- `retryTrial: true`: 심문 직전 체크포인트에서 ‘심문 다시 하기’ 버튼을 보여 준다 (패 엔딩).
- 엔딩을 보면 `config.json`의 `rewards[엔딩ID]`가 해금되어, 다음 회차 새 게임 때 `start` 효과가 적용된다.

### 외전
- 타이틀의 ‘외전’ 버튼으로 시작한다 (엔딩을 하나 이상 본 뒤에 보임). 시작 장면·능력치·기술·부적은 `config.json`의 `side`에서 정한다.
- 외전 단서는 `clues.json`에서 `kind: "side"` (수첩에 ‘외전’ 표시). 엔딩은 `endings.json`의 `side`.

### 회차 (2회차 이상)
- 회차 기록(본 엔딩, 플레이 횟수, 본 장면)은 저장과 별도로 `chasarok_meta_v1`에 남는다.
- 조건 `{ "cycle": 1 }`로 2회차부터만 보이는 대사·선택지·수사 장소를 만든다 (허브 `locations`에도 `if` 사용 가능).
- 상단 ‘빨리 넘기기’를 켜면 전에 본 장면의 대사가 자동으로 넘어간다. 선택지는 숫자 키 1~9로도 고를 수 있다.

---

## 2. 조건 (`if`)

한 객체에 여러 키가 있으면 **모두** 맞아야 한다.

| 키 | 예 | 뜻 |
|---|---|---|
| `flag` / `notFlag` | `"ambush"` | 플래그가 있다 / 없다 |
| `clue` / `notClue` | `"C04"` | 단서가 있다 / 없다 |
| `karmaMin` / `karmaMax` | `4` | 인덕(내부 이름 karma)이 이상 / 이하 |
| `stat` | `{ "wis": 7 }` | 능력치가 이상 |
| `skill` | `"redseal"` | 기술을 익혔다 |
| `clueCount` | `{ "of": ["C03","C04"], "min": 4 }` | 목록 중 가진 단서 수가 이상 |
| `cycle` | `1` | 회차가 이상 (0 = 첫 회차) |
| `ending` | `"dark"` | 그 엔딩을 본 적이 있다 |
| `coinMin` | `10` | 엽전이 이상 |
| `gear` | `"whip"` | 장비를 가졌다 |
| `any` / `all` | `[ {...}, {...} ]` | 하나라도 / 모두 |
| `not` | `{ ... }` | 그 조건이 아닐 때 |

## 3. 효과 (`effects`, `onEnter`)

| 키 | 예 | 뜻 |
|---|---|---|
| `setStats` | `{ "str": 7, "wis": 4, "sin": 4 }` | 능력치 지정 (캐릭터 생성) |
| `str` / `wis` / `sin` | `1` | 능력치 증감 (1~10) |
| `karma` | `-2` | 인덕 증감 (−10~+10). 등급과 효과는 config.json 의 karmaSystem |
| `hp` | `-8` | 체력 증감 (0 아래로는 1에서 멈춤) |
| `heal` | `"full"` | 체력 모두 회복 |
| `clue` | `"C04"` 또는 `["C01","C02"]` | 단서 획득 (이미 있으면 무시) |
| `flag` | `"met_iwon"` 또는 배열 | 플래그 설정 |
| `skill` | `"fire"` | 기술 습득 |
| `items` | `{ "heal": 2 }` | 부적 증감 |
| `xp` | `3` | 수련치 증감 |
| `coin` | `10` | 엽전 증감 |
| `gear` | `"vest"` | 장비 획득 |

능력치 이름: `str` 힘, `wis` 지혜, `sin` 정성.


## 그림 이름과 대신 쓸 그림
- 그림 이름 자리(`enemies.json`의 `image` 등)에는 이름 하나 대신 **배열**을 써도 된다. 앞에서부터 처음 찾은 그림을 쓴다. 예: `["enemy_senior", "char_senior"]` → 전신 전투 그림이 있으면 그것, 없으면 초상.
- 미니게임 정식 그림은 `assets/mg/`에 넣는다. 없으면 지금의 임시 도형이 그대로 나온다. 쓰는 이름: 새벽 종 `mg_bell`·`mg_moktak`, 대청 수색 `mg_wife_watch`·`mg_wife_bow`, 옥단 미행 `mg_okdan`·`mg_dog`·`mg_stonewall`·`mg_prop_straw`·`mg_prop_hareubang`·`mg_prop_jar`, 윷놀이 `mg_mat`·`mg_yut_flat`·`mg_yut_round`, 갈래 길 `bg_forks`·`mg_sign_<ash|foot|cry|thread|needle|flower_white|flower_yellow|cairn|wind|water|feather>`, 장적 찾기 `mg_shelf`, 서천꽃 `mg_flower_<bone|flesh|breath>`·`mg_bones`, 행차 매복 `bg_pass`·`mg_palanquin`·`mg_bearer`·`mg_guard_torch`·`mg_rock`, 마지막 포박 `mg_gangrim_pull`·`mg_yeomra_pull`, 지붕 추격 `mg_gangrim_run`·`mg_roof`·`mg_laundry`·`mg_prop_jar`·`bg_coast`.
- 몇몇 놀이는 대표 그림이 오면 기존 그림도 함께 쓴다: 옥단 미행·행차 매복·장적 찾기의 강림은 `char_gangrim_battle`, 장적 찾기의 귀졸은 `enemy_guard`, 지붕 추격의 까마귀는 `enemy_crow`.
