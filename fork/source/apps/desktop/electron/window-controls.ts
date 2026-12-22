import {screen,app} from 'electron'
import {join} from 'node:path'
import {writeFileSync,readFileSync} from 'node:fs'
import {createPreviewWindowSizing} from '../fork-preview.mjs'
export const previewSizing=createPreviewWindowSizing((bounds:any)=>screen.getDisplayMatching(bounds).workArea)
function sizeColumns(win:any, from:number,to:number){
  previewSizing.set(win,0)
  if(win.isMaximized()||win.isFullScreen()||win.isMinimized()||from===to)return false
  const b=win.getBounds(),w=screen.getDisplayMatching(b).workArea
  const file=join(app.getPath('userData'),'column-sizes20.json')
  let sizes:any={}
  try{const x=JSON.parse(readFileSync(file,'utf8'));if(x&&typeof x==='object')sizes=x}catch{}
  sizes[from]={width:b.width,height:b.height}
  try{writeFileSync(file,JSON.stringify(sizes))}catch{}
  const width=Math.min(w.width,Math.max(640,Number(sizes[to]?.width)||Math.round(250+(b.width-250)*to/from)))
  const height=Math.min(w.height,Math.max(420,Number(sizes[to]?.height)||b.height))
  win.setBounds({width,height,x:Math.max(w.x,Math.min(b.x,w.x+w.width-width)),y:Math.max(w.y,Math.min(b.y,w.y+w.height-height))})
  return true
}
export type WindowControlAction = 'close' | 'minimize' | 'toggle-maximize'

/**
 * Windows, plain Linux and WSLg all draw their caption buttons in the renderer
 * (WindowControls, app/shell/window-controls.tsx): the app deliberately runs
 * without the OS overlay so Linux is uniform across window managers and Windows
 * keeps its DWM frame (shadow, rounded corners, Snap, resize borders).
 * macOS alone keeps the native traffic lights.
 */
export function customWindowControlsEnabled(platform: NodeJS.Platform = process.platform): boolean {
  return platform !== 'darwin'
}

interface ControllableWindow {
  close?: () => void
  focus?: () => void
  isDestroyed?: () => boolean
  isMaximized?: () => boolean
  maximize?: () => void
  minimize?: () => void
  unmaximize?: () => void
}

export function performWindowControl(win: ControllableWindow | null | undefined, action: string): boolean {
  if (!win || win.isDestroyed?.()) {
    return false
  }

  if (/^column-layout:[123]:[123]$/.test(action))return sizeColumns(win,+action.split(':')[1],+action.split(':')[2])
  if (/^preview-width:[0-9]{1,4}$/.test(action))return previewSizing.set(win,Math.min(800,Number(action.slice(14))))
  if (action === 'minimize' && win.minimize) {
    win.minimize()

    return true
  }

  if (action === 'toggle-maximize' && win.maximize && win.unmaximize) {
    if (win.isMaximized?.()) {
      win.unmaximize()
    } else {
      win.maximize()
    }

    // WSLg's RAIL host can keep pointer activation while dropping the keyboard
    // focus after a renderer-owned maximize/restore button invokes Electron.
    // Reassert the BrowserWindow immediately so typing and Ctrl+V continue to
    // reach the existing focused editor instead of requiring an app restart.
    win.focus?.()

    return true
  }

  if (action === 'close' && win.close) {
    win.close()

    return true
  }

  return false
}

export function windowControlState(win: ControllableWindow | null | undefined, customWindowControls: boolean) {
  return {
    customWindowControls,
    isMaximized: Boolean(win && !win.isDestroyed?.() && win.isMaximized?.())
  }
}

interface WindowControlIpc {
  on(channel: string, listener: (event: { sender: Electron.WebContents }, action: unknown) => void): unknown
}

// Registers the renderer → main channel that the Windows/Linux/WSLg window-control buttons
// send on. Kept here (not inline in main.ts) so the registration + dispatch is unit-testable
// without importing the electron entry module.
export function registerWindowControlIpc(
  ipcMain: WindowControlIpc,
  resolveWindow: (sender: Electron.WebContents) => ControllableWindow | null | undefined
): void {
  ipcMain.on('hermes:window-control', (event, action) => {
    performWindowControl(resolveWindow(event.sender), typeof action === 'string' ? action : '')
  })
}
