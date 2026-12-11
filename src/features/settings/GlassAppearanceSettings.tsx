import {Sparkles} from '../../shared/icons'
import {setGlass, useGlassStore} from '../../services/glassAppearance'

export function GlassAppearanceSettings() {
  const enabled = useGlassStore(state => state.enabled)
  return (
    <section className="settings-card glass-appearance-setting">
      <div className="settings-icon">
        <Sparkles />
      </div>
      <div>
        <strong id="glass-appearance-label">玻璃质感（实验）</strong>
        <small>把当前封面模糊成背景，顶栏、卡片和播放栏换成半透明玻璃；深色外观自动换成暗色玻璃</small>
      </div>
      <button className="auto-resume-switch" type="button" role="switch" aria-labelledby="glass-appearance-label" aria-checked={enabled} onClick={() => setGlass(!enabled)}>
        <span aria-hidden="true" />
      </button>
    </section>
  )
}
