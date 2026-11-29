import { ArrowUpCircle } from 'lucide-react'
import { currentDisplayVersion } from '../../shared/version'

/**
 * 自编译分支的「应用更新」卡片。
 *
 * 原作者那套联网检查（app_check_update）指向 bilimusic.cn 的发布清单，
 * 在这台机器上只会提示「发现更新 0.4.6.x」，点下去还会去下官方安装包覆盖我们的补丁。
 * 所以这里整体去掉检查/下载/安装按钮，只保留版本号展示。
 * 自动检查也已在 app/mainWindowRuntime.ts 里一并关掉。
 */
export function UpdateSettings() {
  return <section className="settings-card update-settings" aria-label="应用更新">
    <div className="settings-icon"><ArrowUpCircle /></div>
    <div>
      <strong>应用更新</strong>
      <small>当前版本 {currentDisplayVersion} · 本机自编译版，已关闭联网检查</small>
    </div>
  </section>
}
