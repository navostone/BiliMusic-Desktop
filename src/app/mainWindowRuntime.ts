import type { QueryClient } from '@tanstack/react-query'
import { startAutomaticLyrics } from '../features/lyrics/automaticLyrics'
import { startCreatorQueue } from '../features/player/creatorQueue'
import { startPreloadingNextTrack } from '../features/player/preloadNextTrack'
import { startFloatingLyrics } from '../features/lyrics/floatingLyricsRuntime'
import { startListeningStatistics } from '../features/player/listeningStatistics'
import { installAccountQueryScope } from '../services/queryKeys'
import { startCloudSync } from '../features/sync/librarySync'
import { installLocalPlayback } from './localPlayback'

export function installMainWindowRuntime(client: QueryClient) {
  const stop = [
    installAccountQueryScope(client),
    installLocalPlayback(client),
    // 自编译分支：关闭作者版的联网检查更新（避免提示去官方发布页升级）
    startCloudSync(client),
    startAutomaticLyrics(),
    startListeningStatistics(),
    startPreloadingNextTrack(),
    startCreatorQueue(),
    startFloatingLyrics(),
  ]
  return () => {
    while (stop.length) stop.pop()?.()
  }
}
