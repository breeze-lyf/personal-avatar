import { BrainCircuit, Sparkles } from "lucide-react";

export function Header() {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">LYF</div>
        <div>
          <strong>罗宇锋数字分身</strong>
          <span>AI 产品经理 · 本体图谱与语义建模</span>
        </div>
      </div>
      <nav className="topbar-nav" aria-label="工作台导航">
        <a className="active" href="#workspace"><BrainCircuit size={15} />分身工作台</a>
        <a href="https://stock.yufeng.fun" target="_blank" rel="noreferrer noopener"><Sparkles size={15} />摸鱼专区</a>
      </nav>
      <div className="top-actions">
        <div className="runtime-status">
          <span className="live-dot" />
          分身在线
        </div>
        <div className="avatar-small">罗</div>
      </div>
    </header>
  );
}
