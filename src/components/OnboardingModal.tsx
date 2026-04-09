import { useMemo, useState } from "react";

type Props = {
  onSkip: () => void;
  onFinish: () => void;
};

type Step = {
  title: string;
  desc: string;
};

const STEPS: Step[] = [
  {
    title: "第 1 步：认识“气”",
    desc: "每颗棋子上下左右的空位就是“气”。气被堵完，棋子会被提走。",
  },
  {
    title: "第 2 步：怎么提子",
    desc: "把棋下在对方最后一口气上，就能一次提掉整块棋子。",
  },
  {
    title: "第 3 步：停一手",
    desc: "暂时不想下可以点“停一手”。双方连续停一手会进入结算。",
  },
  {
    title: "第 4 步：本游戏胜负",
    desc: "先吃到目标提子数就赢；若双方都停一手，再比较提子数，多者胜。",
  },
];

export function OnboardingModal({ onSkip, onFinish }: Props) {
  const [idx, setIdx] = useState(0);
  const step = STEPS[idx]!;
  const progressText = useMemo(() => `${idx + 1}/${STEPS.length}`, [idx]);
  const isLast = idx === STEPS.length - 1;

  return (
    <div className="onboarding-mask" role="dialog" aria-modal="true" aria-label="新手引导">
      <div className="onboarding-card">
        <p className="onboarding-progress">新手引导 {progressText}</p>
        <h2>{step.title}</h2>
        <p className="onboarding-desc">{step.desc}</p>
        <div className="onboarding-actions">
          <button type="button" className="btn btn-secondary" onClick={onSkip}>
            跳过
          </button>
          {isLast ? (
            <button type="button" className="btn" onClick={onFinish}>
              完成并开始第一关
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() => setIdx((v) => Math.min(STEPS.length - 1, v + 1))}
            >
              下一步
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
