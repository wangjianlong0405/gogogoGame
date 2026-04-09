type Props = {
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  /** 指向页面上说明「防误触」的节点 id（仅在被引用元素存在时传入） */
  confirmMoveAriaDescribedBy?: string;
};

export function PreferenceRow({
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  confirmMoveAriaDescribedBy,
}: Props) {
  return (
    <div
      className="settings-row settings-row--inline"
      role="group"
      aria-label="反馈与落子"
    >
      <label className="settings-label">
        <input
          type="checkbox"
          checked={sound}
          onChange={(e) => onSound(e.target.checked)}
        />{" "}
        音效
      </label>
      <label className="settings-label">
        <input
          type="checkbox"
          checked={haptics}
          onChange={(e) => onHaptics(e.target.checked)}
        />{" "}
        振动
      </label>
      <label
        className="settings-label"
        title="仅在吃子练习中生效；双人对弈与电脑对弈仍为点一下落子"
      >
        <input
          type="checkbox"
          checked={confirmMove}
          onChange={(e) => onConfirmMove(e.target.checked)}
          aria-describedby={confirmMoveAriaDescribedBy}
        />{" "}
        练习防误触
      </label>
    </div>
  );
}
