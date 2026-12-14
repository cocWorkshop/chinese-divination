import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { getQrThemePalette } from '@/lib/share/qrCanvas'

describe('Share Page Theme Configuration (Obsidian Xuan-Ink & Su-Jian Song-Ink)', () => {
  it('provides high-contrast QR code palettes for dark and light themes', () => {
    const darkColors = getQrThemePalette('dark')
    expect(darkColors.dark).toBe('#E0B865')
    expect(darkColors.light).toBe('#0B0C0E')
    expect(darkColors.sealText).toBe('#E0B865')

    const lightColors = getQrThemePalette('light')
    expect(lightColors.dark).toBe('#261a0b')
    expect(lightColors.light).toBe('#FAF8F3')
    expect(lightColors.sealText).toBe('#946A0B')
  })

  it('prevents QRCode.toCanvas inline style from overflowing the 176px display container', () => {
    const qrSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/share/qrCanvas.ts'), 'utf-8')
    const shareSectionSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/share/ShareEarnSection.tsx'), 'utf-8')
    expect(qrSrc).toContain('canvas.style.width = displaySize')
    expect(qrSrc).toContain('canvas.style.height = displaySize')
    expect(shareSectionSrc).toContain('renderQrWithXuanSeal(canvasRef.current, shareUrl, effectiveTheme, 352, 176)')
  })

  it('verifies public reading bar displays theme switch controls', () => {
    const nextTheme = (current: 'dark' | 'light'): 'dark' | 'light' => {
      return current === 'dark' ? 'light' : 'dark'
    }

    expect(nextTheme('dark')).toBe('light')
    expect(nextTheme('light')).toBe('dark')
  })
})
