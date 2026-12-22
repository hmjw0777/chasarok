# 트레일러 만드는 법

나온 파일: `chasarok/promo/media/trailer.mp4`(1080p60, PC와 발표용) · `trailer_m.mp4`(720p60, 휴대폰용) · `trailer.webp`(대표 장면)

1. **찍기** (`capture/`): 게임의 시계를 6 ~ 12배 늦춰 1080p로 찍고 60fps로 묶는다. 게임 파일은 고치지 않는다. 찍을 때만 바꾼 것은 다섯이다: 심문은 둘째 물음부터, 심문에서 '남편'이 나오는 줄은 뺌(범인을 짐작하게 한다), 상대 얼굴은 그림자, 주사위는 8로 고정, 불씨 장면의 넋 체력은 90.
2. **엮기** (`src/`): Remotion 4.0.551. 컷 · 글자 · 붓질 자리는 모두 `src/cuts.ts` 에 '박' 단위로 적혀 있다. **음악이 바뀌면 `BPM` 과 `at` 만 고친다.**
3. **소리** (`mix.py`): Suno에서 받은 `trailer_1`(132BPM · 55초)을 구역이 시작하는 자리에서 잘라 30초로 잇고, 효과음을 얹는다. 자른 자리는 `CUTS` 에 있다. `python3 mix.py 나갈파일.wav 음악.wav`. 끝에서 `alimiter` 로 가장 큰 소리를 −1.3dB 아래로 누른다 (전체 크기 −13.7 LUFS):
   `ffmpeg -i 섞은것.wav -af "aresample=192000,alimiter=limit=0.86:attack=2:release=60:level=false,aresample=48000" -c:a pcm_s16le 나갈것.wav`
   - 네 기술의 소리는 게임의 `assets/sfx/` 것이다. 12-23에 사령의 일갈(`shout_in` · `shout`)과 적패지(`seal_open` · `seal`)도 새 소리로 바꿨다.
   - **소리만 바꿀 때**는 영상을 다시 만들지 않는다. 음악 대신 `_m.npy`(앞서 잘라 이은 음악)를 주어 효과음만 다시 얹고, `ffmpeg -i 옛영상.mp4 -i 새소리.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart 새영상.mp4` 로 끼운다(휴대폰용은 128k). `_m.npy` 는 저장소에 없다. 없으면 작성자가 `trailer_1` 을 다시 올려야 한다.
4. **내보내기**: H.264 High · yuv420p · bt709 · AAC 192k · `+faststart`

스크립트 속 폴더 경로(`/tmp/…/scratchpad/tr`)는 만든 자리의 것이다. 다시 쓸 때는 바꾼다. 찍은 조각 영상과 원본 음악은 저장소에 올리지 않는다.
