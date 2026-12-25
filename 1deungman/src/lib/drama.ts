// 두, 두, 둥 연출의 박자와 북소리. 첫 화면과 자막이 도착한 화면이 함께 쓴다.
// [장면 이름, 머무는 시간(ms), 북소리 높이, 크기]
export const BEATS = [["b1", 1050, 120, 0.5], ["b2", 1050, 120, 0.6], ["b3", 1900, 88, 0.95]] as const;
export type Beat = (typeof BEATS)[number][0];
export const calmPlease = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches;

// 북소리는 음원 파일 없이 만든다. 소리를 못 내는 브라우저에서는 글자만 나온다.
export function drum(ac: AudioContext | null, pitch: number, volume: number, length: number) {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch * 0.42, t + length * 0.6);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + length);
}
export function drumFor(ac: AudioContext | null, [name, , pitch, volume]: (typeof BEATS)[number]) {
  drum(ac, pitch, volume, name === "b3" ? 1.5 : 0.5);
  if (name === "b3") drum(ac, 176, 0.35, 0.7);
}
