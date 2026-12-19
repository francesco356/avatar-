import { useEffect, useRef, useState } from 'react';
import { AvatarMood } from '../types';
import { MouthViseme } from '../utils/speech';

interface AnimatedBunnyProps {
  mood: AvatarMood;
  viseme: MouthViseme;
  isSpeaking: boolean;
  isListening: boolean;
  avatarName: string;
  warmLighting?: boolean;
}

/**
 * Film-style 60fps animated cartoon rabbit with continuous squash-and-stretch,
 * follow-through ears, natural eye blinks/saccades, nose twitch, articulated
 * gesturing arm, walking cycle, and live lip-sync viseme mouth shapes.
 */
export function AnimatedBunny({
  mood,
  viseme,
  isSpeaking,
  isListening,
  avatarName,
  warmLighting = false,
}: AnimatedBunnyProps) {
  const [time, setTime] = useState(0);
  const [blink, setBlink] = useState(false);
  const [noseTwitch, setNoseTwitch] = useState(0);
  const [gazeOffset, setGazeOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const moodRef = useRef(mood);
  const speakingRef = useRef(isSpeaking);
  moodRef.current = mood;
  speakingRef.current = isSpeaking;

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) setReducedMotion(true);
  }, []);

  // Fluid 60fps animation clock
  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      setTime((now - start) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Natural blinking (occasional double blink like animated movies!)
  useEffect(() => {
    let timer = 0;
    const loop = () => {
      const delay = 2200 + Math.random() * 2600;
      timer = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => {
          setBlink(false);
          if (Math.random() > 0.72) {
            window.setTimeout(() => {
              setBlink(true);
              window.setTimeout(() => {
                setBlink(false);
                loop();
              }, 110);
            }, 130);
          } else {
            loop();
          }
        }, 125);
      }, delay);
    };
    loop();
    return () => window.clearTimeout(timer);
  }, []);

  // Subtle rabbit nose twitch + natural eye glances
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Math.random() > 0.55) {
        setNoseTwitch(1);
        window.setTimeout(() => setNoseTwitch(0), 220);
      }
      if (moodRef.current === 'pointing') {
        setGazeOffset({ x: 4.5, y: -1 });
      } else if (speakingRef.current) {
        setGazeOffset({
          x: (Math.random() - 0.5) * 3.5,
          y: (Math.random() - 0.5) * 1.8,
        });
      } else {
        setGazeOffset({
          x: (Math.random() - 0.5) * 2.5,
          y: 0,
        });
      }
    }, 1450);
    return () => window.clearInterval(id);
  }, []);

  const activeViseme: MouthViseme = isSpeaking ? viseme : 'closed';

  // Fluid sinusoidal Disney-style physics (primary + delayed follow-through)
  const breath = Math.sin(time * 2.4);
  const breathLag = Math.sin(time * 2.4 - 0.55);
  const talkBeat = isSpeaking ? Math.sin(time * 9.5) : 0;
  const talkBeatLag = isSpeaking ? Math.sin(time * 9.5 - 0.6) : 0;
  const walkCycle = mood === 'walking' ? Math.sin(time * 7.2) : 0;
  const walkBounce = mood === 'walking' ? Math.abs(Math.sin(time * 7.2)) : 0;

  // Whole-character horizontal drift when walking on the beach
  const stageGlideX = mood === 'walking' ? Math.sin(time * 1.6) * 22 : 0;
  const torsoY = -walkBounce * 11 - Math.abs(talkBeat) * (isSpeaking ? 3.5 : 0) + breath * 2.2;
  const squashX = 1 + breath * 0.012 + (mood === 'walking' ? (walkBounce - 0.5) * -0.025 : 0);
  const squashY = 1 - breath * 0.015 + (mood === 'walking' ? (walkBounce - 0.5) * 0.032 : 0);

  // Head tilt & bob with organic follow-through
  const headTilt = isListening
    ? -7 + Math.sin(time * 2.2) * 1.6
    : mood === 'warning'
    ? -4 + Math.sin(time * 4.5) * 1.5
    : mood === 'pointing'
    ? 5 + Math.sin(time * 2.5) * 1.2
    : isSpeaking
    ? talkBeat * 3.8 + breathLag * 1.5
    : breathLag * 1.8;

  const headBobY = isSpeaking ? Math.abs(talkBeatLag) * -3.8 : breathLag * 1.6;

  // Independent trailing ear physics
  const earLeftRotate = isListening
    ? -8 + Math.sin(time * 3.2) * 2
    : -19 + breathLag * 3.5 + talkBeatLag * 5.2 + walkCycle * 4;

  const earRightRotate = isListening
    ? 4 - Math.sin(time * 3.2) * 2
    : 10 - breathLag * 2.8 - talkBeatLag * 4.5 - walkCycle * 4;

  // Articulated arm angles
  const rightArmAngle =
    mood === 'pointing'
      ? -19 + Math.sin(time * 3.4) * 3.5
      : mood === 'warning'
      ? -34 + Math.sin(time * 6.5) * 4
      : mood === 'walking'
      ? walkCycle * 22
      : isSpeaking
      ? -10 + Math.sin(time * 6.2) * 14
      : breath * 2.5;

  const leftArmAngle =
    mood === 'walking'
      ? -walkCycle * 18
      : isSpeaking
      ? Math.sin(time * 5.0 + 1) * 4
      : breath * -1.8;

  // Tail joyful wag
  const tailWag = isSpeaking
    ? Math.sin(time * 10) * 11
    : mood === 'walking'
    ? walkCycle * 14
    : Math.sin(time * 2.8) * 3.5;

  // Walking legs
  const leftLegY = mood === 'walking' ? Math.max(0, -walkCycle) * -14 : 0;
  const rightLegY = mood === 'walking' ? Math.max(0, walkCycle) * -14 : 0;
  const leftFootTilt = mood === 'walking' ? walkCycle * -10 : 0;
  const rightFootTilt = mood === 'walking' ? walkCycle * 10 : 0;

  return (
    <div
      className="relative h-full w-full flex items-end justify-center select-none"
      role="img"
      aria-label={`Avatar animato ${avatarName}`}
    >
      <svg
        viewBox="0 0 360 460"
        className="h-full w-full max-w-[360px] overflow-visible"
        style={{
          filter: warmLighting
            ? 'drop-shadow(0 12px 22px rgba(28, 34, 42, 0.28)) saturate(1.06)'
            : 'drop-shadow(0 8px 16px rgba(15, 23, 42, 0.16))',
        }}
      >
        <defs>
          <linearGradient id="bunnyVestGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id="bunnyFurGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="52%" stopColor="#778696" />
            <stop offset="100%" stopColor="#586573" />
          </linearGradient>
          <linearGradient id="bunnyWhiteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="78%" stopColor="#F5F7FA" />
            <stop offset="100%" stopColor="#DDE4EC" />
          </linearGradient>
          <radialGradient id="contactShadowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(18, 22, 28, 0.42)" />
            <stop offset="65%" stopColor="rgba(18, 22, 28, 0.18)" />
            <stop offset="100%" stopColor="rgba(18, 22, 28, 0)" />
          </radialGradient>
        </defs>

        {/* Grounded Contact Shadow (follows horizontal glide & jump height!) */}
        <ellipse
          cx={180 + stageGlideX}
          cy="437"
          rx={92 - walkBounce * 14}
          ry={15 - walkBounce * 2}
          fill="url(#contactShadowGrad)"
        />

        {/* Animated Full Character Group */}
        <g transform={`translate(${stageGlideX}, 0)`}>
          {/* Legs stay anchored to the floor line */}
          <g transform={`translate(0, ${leftLegY})`}>
            <path
              d="M140 342 L134 398 L162 400 L166 346 Z"
              fill="url(#bunnyFurGrad)"
              stroke="#1A2027"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <g transform={`rotate(${leftFootTilt} 145 412)`}>
              <path
                d="M100 416 C100 398 134 394 164 402 C170 408 168 424 156 426 L108 428 C100 428 98 422 100 416 Z"
                fill="url(#bunnyWhiteGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M116 410 Q114 420 116 427" stroke="#1A2027" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M132 408 Q131 419 133 426" stroke="#1A2027" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </g>

          <g transform={`translate(0, ${rightLegY})`}>
            <path
              d="M196 346 L202 398 L230 396 L220 342 Z"
              fill="url(#bunnyFurGrad)"
              stroke="#1A2027"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <g transform={`rotate(${rightFootTilt} 215 412)`}>
              <path
                d="M196 402 C226 394 260 398 260 418 C262 424 258 428 250 428 L202 426 C192 424 190 410 196 402 Z"
                fill="url(#bunnyWhiteGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M228 408 Q229 419 227 426" stroke="#1A2027" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M244 410 Q246 420 244 427" stroke="#1A2027" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </g>

          {/* Upper body with squash-and-stretch breathing pivoted at hips */}
          <g transform={`translate(180, 360) scale(${squashX}, ${squashY}) translate(-180, ${-360 + torsoY})`}>
            {/* Fluffy Tail */}
            <g transform={`rotate(${tailWag} 224 318)`}>
              <path
                d="M214 316 C244 294 268 308 260 330 C272 342 256 364 232 356 C220 352 212 338 214 316 Z"
                fill="url(#bunnyWhiteGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </g>

            {/* Left Arm */}
            <g transform={`rotate(${leftArmAngle} 138 250)`}>
              <path
                d="M138 248 C100 256 88 286 106 312 L134 304 C122 288 128 274 146 270 Z"
                fill="url(#bunnyFurGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M104 306 C92 314 94 334 114 336 C128 338 140 326 138 312 C136 302 118 298 104 306 Z"
                fill="url(#bunnyWhiteGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M112 315 L122 324" stroke="#1A2027" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M120 310 L129 318" stroke="#1A2027" strokeWidth="2.8" strokeLinecap="round" />
            </g>

            {/* Torso */}
            <path
              d="M132 232 C126 276 128 328 140 356 C164 366 196 366 220 356 C232 328 234 276 226 232 Z"
              fill="url(#bunnyFurGrad)"
              stroke="#1A2027"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M152 246 C146 286 148 330 160 352 C172 358 188 358 200 352 C212 330 214 286 208 246 Z"
              fill="url(#bunnyWhiteGrad)"
              stroke="#1A2027"
              strokeWidth="3.5"
            />

            {/* Tailored Cobalt Blue Waistcoat */}
            <path
              d="M134 234 L162 242 L156 346 L128 334 C126 296 128 260 134 234 Z"
              fill="url(#bunnyVestGrad)"
              stroke="#1A2027"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M226 234 L198 242 L204 346 L232 334 C234 296 232 260 226 234 Z"
              fill="url(#bunnyVestGrad)"
              stroke="#1A2027"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="148" cy="296" r="4" fill="#1A2027" />
            <circle cx="147" cy="316" r="4" fill="#1A2027" />

            {/* Warm Sunlight Rim Highlight on vest when outdoors */}
            {warmLighting && (
              <path
                d="M136 240 L141 330"
                stroke="rgba(255, 248, 220, 0.55)"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}

            {/* Crimson & Teal Striped Scarf */}
            <path
              d="M142 226 C164 242 198 242 218 226 L224 242 C200 258 162 258 138 242 Z"
              fill="#DC2626"
              stroke="#1A2027"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path d="M158 235 L164 249" stroke="#0D9488" strokeWidth="5" />
            <path d="M180 238 L184 252" stroke="#0D9488" strokeWidth="5" />
            <path d="M202 234 L206 248" stroke="#0D9488" strokeWidth="5" />
            {/* Scarf tails flutter subtly in coastal breeze */}
            <g transform={`rotate(${Math.sin(time * 3.1) * 5} 178 248)`}>
              <path
                d="M174 246 L160 286 L178 278 L186 248 Z"
                fill="#DC2626"
                stroke="#1A2027"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d="M184 246 L204 282 L188 286 L178 248 Z"
                fill="#0D9488"
                stroke="#1A2027"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </g>
            <ellipse cx="180" cy="248" rx="11" ry="9" fill="#B91C1C" stroke="#1A2027" strokeWidth="3.5" />

            {/* Articulated Right Arm (Gesturing & Pointing) */}
            <g transform={`rotate(${rightArmAngle} 224 250)`}>
              <path
                d="M222 246 C260 244 280 226 292 198 L272 190 C262 212 246 226 218 228 Z"
                fill="url(#bunnyFurGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M266 196 C272 184 294 188 298 202 C292 212 272 210 266 196 Z"
                fill="url(#bunnyWhiteGrad)"
                stroke="#1A2027"
                strokeWidth="3.8"
              />
              <g transform="translate(274, 152)">
                <path
                  d="M12 48 C2 36 2 18 14 14 C16 0 28 -2 30 14 C36 12 42 18 38 28 C46 30 46 42 36 48 C28 54 18 54 12 48 Z"
                  fill="url(#bunnyWhiteGrad)"
                  stroke="#1A2027"
                  strokeWidth="3.8"
                  strokeLinejoin="round"
                />
                {(mood === 'pointing' || isSpeaking) && (
                  <path
                    d="M22 14 C24 -8 34 -12 34 10"
                    fill="url(#bunnyWhiteGrad)"
                    stroke="#1A2027"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                )}
                <path d="M18 36 L24 44" stroke="#1A2027" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M26 34 L31 42" stroke="#1A2027" strokeWidth="2.6" strokeLinecap="round" />
              </g>
            </g>

            {/* Head with Organic Follow-through */}
            <g transform={`translate(0, ${headBobY}) rotate(${headTilt} 180 232)`}>
              {/* Left Ear */}
              <g transform={`rotate(${earLeftRotate} 154 128)`}>
                <path
                  d="M150 132 C136 86 126 32 146 18 C166 10 176 68 172 130 Z"
                  fill="url(#bunnyFurGrad)"
                  stroke="#1A2027"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M152 124 C144 86 138 46 148 36 C160 32 164 76 164 124 Z"
                  fill="#F4A1A8"
                  stroke="#1A2027"
                  strokeWidth="2.5"
                />
              </g>

              {/* Right Ear */}
              <g transform={`rotate(${earRightRotate} 204 126)`}>
                <path
                  d="M188 130 C186 70 198 16 218 22 C236 30 226 88 208 132 Z"
                  fill="url(#bunnyFurGrad)"
                  stroke="#1A2027"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M196 122 C196 78 204 38 214 40 C222 48 214 88 204 124 Z"
                  fill="#F4A1A8"
                  stroke="#1A2027"
                  strokeWidth="2.5"
                />
              </g>

              {/* Head Crown */}
              <path
                d="M126 174 C122 132 146 108 180 108 C214 108 238 132 234 174 C244 196 232 222 208 230 C192 236 168 236 152 230 C128 222 116 196 126 174 Z"
                fill="url(#bunnyFurGrad)"
                stroke="#1A2027"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              {/* Forehead tuft */}
              <path
                d="M168 110 L176 92 L184 108 L192 94 L194 110"
                fill="url(#bunnyFurGrad)"
                stroke="#1A2027"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Fluffy White Cheeks */}
              <path
                d="M108 186 C120 168 144 166 158 176 C172 170 188 170 202 176 C216 166 240 168 252 186 C244 196 242 204 248 210 C230 220 218 226 204 232 C188 238 172 238 156 232 C142 226 130 220 112 210 C118 204 116 196 108 186 Z"
                fill="url(#bunnyWhiteGrad)"
                stroke="#1A2027"
                strokeWidth="3.8"
                strokeLinejoin="round"
              />

              {/* Expressive Eyes */}
              <g>
                <ellipse cx="160" cy="158" rx="18" ry="22" fill="#FFFFFF" stroke="#1A2027" strokeWidth="3.8" />
                <ellipse cx="200" cy="158" rx="18" ry="22" fill="#FFFFFF" stroke="#1A2027" strokeWidth="3.8" />

                {blink ? (
                  <>
                    <path d="M144 159 Q160 168 176 159" stroke="#1A2027" strokeWidth="4.5" fill="none" strokeLinecap="round" />
                    <path d="M184 159 Q200 168 216 159" stroke="#1A2027" strokeWidth="4.5" fill="none" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <ellipse cx={162 + gazeOffset.x} cy={160 + gazeOffset.y} rx="10" ry="13" fill="#B45309" stroke="#1A2027" strokeWidth="2" />
                    <ellipse cx={163 + gazeOffset.x} cy={160 + gazeOffset.y} rx="5.5" ry="7.5" fill="#16181A" />
                    <circle cx={159 + gazeOffset.x} cy={154 + gazeOffset.y} r="3.4" fill="#FFFFFF" />

                    <ellipse cx={198 + gazeOffset.x} cy={160 + gazeOffset.y} rx="10" ry="13" fill="#B45309" stroke="#1A2027" strokeWidth="2" />
                    <ellipse cx={197 + gazeOffset.x} cy={160 + gazeOffset.y} rx="5.5" ry="7.5" fill="#16181A" />
                    <circle cx={194 + gazeOffset.x} cy={154 + gazeOffset.y} r="3.4" fill="#FFFFFF" />
                  </>
                )}

                {/* Animated Eyebrows */}
                <path
                  d={
                    mood === 'warning'
                      ? 'M144 134 L172 140'
                      : isSpeaking
                      ? `M144 ${131 - Math.abs(talkBeat) * 3} Q158 ${124 - Math.abs(talkBeat) * 3} 172 132`
                      : 'M144 134 Q158 128 172 135'
                  }
                  stroke="#1A2027"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={
                    mood === 'warning'
                      ? 'M216 134 L188 140'
                      : isSpeaking
                      ? `M188 132 Q202 ${124 - Math.abs(talkBeat) * 3} 216 ${131 - Math.abs(talkBeat) * 3}`
                      : 'M188 135 Q202 128 216 134'
                  }
                  stroke="#1A2027"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>

              {/* Nose with playful twitch */}
              <g transform={`translate(0, ${-noseTwitch * 2.5})`}>
                <path
                  d="M170 176 C170 170 190 170 190 176 C190 183 184 187 180 187 C176 187 170 183 170 176 Z"
                  fill="#F08A92"
                  stroke="#1A2027"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <ellipse cx="177" cy="175" rx="3.2" ry="1.8" fill="#FDE2E4" />
              </g>

              {/* Whiskers (subtle breeze sway) */}
              <path d={`M128 190 L98 ${186 + breath * 1.4}`} stroke="#1A2027" strokeWidth="2.5" strokeLinecap="round" />
              <path d={`M128 198 L96 ${202 + breath * 1.8}`} stroke="#1A2027" strokeWidth="2.5" strokeLinecap="round" />
              <path d={`M232 190 L262 ${186 + breath * 1.4}`} stroke="#1A2027" strokeWidth="2.5" strokeLinecap="round" />
              <path d={`M232 198 L264 ${202 + breath * 1.8}`} stroke="#1A2027" strokeWidth="2.5" strokeLinecap="round" />

              {/* Real-Time Lip-Sync Mouth */}
              <g transform="translate(180, 206)">
                {activeViseme === 'closed' && (
                  <>
                    <path d="M-24 -6 Q0 12 24 -6" fill="none" stroke="#1A2027" strokeWidth="4" strokeLinecap="round" />
                    <rect x="-7" y="1" width="7" height="10" rx="2" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.4" />
                    <rect x="0" y="1" width="7" height="10" rx="2" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.4" />
                  </>
                )}

                {activeViseme === 'mbp' && (
                  <path
                    d="M-20 0 Q0 -4 20 0 Q0 4 -20 0 Z"
                    fill="#9F1239"
                    stroke="#1A2027"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                )}

                {activeViseme === 'fv' && (
                  <>
                    <path
                      d="M-20 -4 Q0 8 20 -4"
                      fill="#7F1D1D"
                      stroke="#1A2027"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    />
                    <rect x="-9" y="-3" width="9" height="8" rx="1.5" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.2" />
                    <rect x="0" y="-3" width="9" height="8" rx="1.5" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.2" />
                  </>
                )}

                {activeViseme === 'ee' && (
                  <>
                    <path
                      d="M-24 -6 Q0 24 24 -6 Q0 2 -24 -6 Z"
                      fill="#6B1422"
                      stroke="#1A2027"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    />
                    <path d="M-12 7 Q0 15 12 7" fill="#F06E7B" />
                    <rect x="-8" y="-3" width="8" height="9" rx="1.5" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.2" />
                    <rect x="0" y="-3" width="8" height="9" rx="1.5" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.2" />
                  </>
                )}

                {activeViseme === 'aa' && (
                  <>
                    <path
                      d="M-22 -8 C-24 26 24 26 22 -8 Q0 -2 -22 -8 Z"
                      fill="#6B1422"
                      stroke="#1A2027"
                      strokeWidth="3.8"
                      strokeLinejoin="round"
                    />
                    <ellipse cx="0" cy="14" rx="12" ry="7" fill="#F06E7B" />
                    <rect x="-8" y="-6" width="8" height="10" rx="1.5" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.2" />
                    <rect x="0" y="-6" width="8" height="10" rx="1.5" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2.2" />
                  </>
                )}

                {activeViseme === 'oo' && (
                  <>
                    <ellipse cx="0" cy="4" rx="12" ry="14" fill="#6B1422" stroke="#1A2027" strokeWidth="3.8" />
                    <ellipse cx="0" cy="12" rx="7" ry="4.5" fill="#F06E7B" />
                    <rect x="-5.5" y="-9" width="5.5" height="7" rx="1" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2" />
                    <rect x="0" y="-9" width="5.5" height="7" rx="1" fill="#FFFFFF" stroke="#1A2027" strokeWidth="2" />
                  </>
                )}
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
