# 종이가 타는 영상 만들기. 새 폴더에 이 폴더의 파일을 모두 복사한 뒤 거기서 실행한다
#   REPO=저장소 경로  SND=Suno 원본에서 자른 소리(out_fire · out_ember · fireB .wav)가 있는 폴더  bash 만들기.sh
#   종이만 바꿀 때: 새 그림을 1920×1080 paper.png 로 두고 실행한다. 'char.png'(같은 종이가 까맣게 탄 그림)가 있으면 탄 자리에 쓴다
set -e; : "${REPO:?}"; mkdir -p w; T="$REPO/chasarok/talk"
[ -f cover.png ] || NODE_PATH=$(npm root -g) node cover.mjs
[ -f paper.png ] || python3 paper.py
gcc -O3 -march=native -shared -fPIC -o fmm.so fmm.c -lm; python3 front.py; python3 sim.py            # 불이 번지는 길 → 불꽃 · 불티
for k in 0 1 2 3; do python3 chunk.py $k 4 & done; wait; printf "file 'w/c%d.mkv'\n" 0 1 2 3 > list.txt      # 264장 그리기 (약 2분)
if [ -n "$SND" ]; then python3 snd.py .88; ffmpeg -v error -y -i burn_raw.wav -af "aresample=192000,alimiter=limit=0.86:attack=2:release=60:level=false,aresample=48000" -c:a pcm_s16le burn.wav
else ffmpeg -v error -y -i "$T/media/paper_burn.mp4" -vn burn.wav; fi                                 # 소리 원본이 없으면 지금 영상의 소리를 그대로 쓴다
ffmpeg -v error -y -f concat -safe 0 -i list.txt -i burn.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 21 -maxrate 18M -bufsize 18M -profile:v high -level 4.2 -g 60 -bf 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 160k -movflags +faststart paper_burn.mp4
ffmpeg -v error -y -i paper_burn.mp4 -vf "scale=in_color_matrix=bt709:in_range=tv" -frames:v 1 w/first.png; python3 -c "from PIL import Image; Image.open('w/first.png').convert('RGB').save('paper.webp',quality=82,method=6)"
echo "paper_burn.mp4 → chasarok/talk/media/ · paper.webp → chasarok/talk/img/ 에 넣고, talk/index.html 의 영상 주소 뒤 ?v= 값을 바꾼다"
