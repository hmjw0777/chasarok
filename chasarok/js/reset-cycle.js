// 회차 초기화 (12-21 작성자 요청: 설정에 회차 초기화 · 두 번 확인)
// 지우는 것: 회차 수 · 본 결말(엔딩 도감 · 도감 펼침 기록 · 회차 보상 · 외전 열림)
// 12-21 작성자 요청: 이어하던 이야기 저장(이어하기)도 지운다
// 남기는 것: 난이도 · 소리 설정 · 본 장면 기록(건너뛰기용)
import { meta, saveMeta, clearSave, clearCheckpoint } from './state.js';
import { askConfirm, toast } from './ui.js';

const GALLERY_KEY = 'chasarok_gallery_v1';   // state.js 의 예전 엔딩 도감 칸 (meta() 가 다시 합치므로 같이 지운다)

export function canResetCycle() { const m = meta(); return !!(m.plays || m.endings.length || localStorage.getItem('chasarok_save_v1')); }

// 돌려주는 값: 지웠으면 true
export async function resetCycle() {
  if (!canResetCycle()) { toast('지울 회차 기록이 없습니다'); return false; }
  const m = meta();
  if (!await askConfirm({ title: '회차를 처음으로 되돌릴까요?', body: `지금 ${m.plays + 1}회차입니다. 회차 수, 엔딩 도감, 회차 보상, 외전 열림, 이어하던 이야기가 모두 사라집니다. 설정은 남습니다.`, ok: '다음', cancel: '그만두기', danger: true })) return false;
  if (!await askConfirm({ title: '정말 초기화하시겠습니까?', body: '되돌릴 수 없습니다.', ok: '초기화', cancel: '그만두기', danger: true })) return false;
  m.plays = 0; m.endings = []; m.shown = [];   // shown 도 비워야 다시 얻은 결말에 '새 결말' 연출이 나온다
  try { localStorage.removeItem(GALLERY_KEY); saveMeta(m); clearSave(); clearCheckpoint(); } catch { toast('저장이 막혀 초기화하지 못했습니다', true); return false; }
  toast('회차를 초기화했습니다');
  return true;
}
