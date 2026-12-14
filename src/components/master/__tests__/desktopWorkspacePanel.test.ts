import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('Desktop Split-Screen Sanctuary Workspace (Design A)', () => {
  it('MainContent should apply responsive right margins and transition on desktop workspace routes', () => {
    const mainContentPath = path.resolve(__dirname, '../../MainContent.tsx')
    const content = fs.readFileSync(mainContentPath, 'utf-8')

    // Workspace route detection
    expect(content).toContain("pathname?.startsWith('/divination') || pathname?.startsWith('/reading')")
    // Only applies when expanded
    expect(content).toContain("isWorkspace && shape === 'expanded'")
    // Responsive desktop margin classes (440px -> 480px -> 520px)
    expect(content).toContain('lg:mr-[440px] xl:mr-[480px] 2xl:mr-[520px]')
    // Smooth transition
    expect(content).toContain('transition-all duration-300 ease-out')
    // Mobile is untouched (< lg has no breakpoint-unqualified mr classes)
    expect(content).not.toMatch(/\s+mr-\[\d+px\]/)
  })

  it('ExpandedView should dock as an inline right panel on desktop workspace routes and hide desktop backdrop', () => {
    const expandedViewPath = path.resolve(__dirname, '../widget/ExpandedView.tsx')
    const content = fs.readFileSync(expandedViewPath, 'utf-8')

    // Detect workspace
    expect(content).toContain("pathname?.startsWith('/divination') || pathname?.startsWith('/reading')")
    // Desktop docking classes
    expect(content).toContain('lg:top-16 lg:bottom-0 lg:right-0 lg:left-auto lg:w-[440px] xl:w-[480px] 2xl:w-[520px] lg:z-30 lg:p-0 lg:block')
    // Hide dark backdrop on desktop so left side remains interactive
    expect(content).toContain("isWorkspace ? 'lg:hidden' : ''")
    // Inner card styling: left gold border, full height on desktop
    expect(content).toContain('lg:w-full lg:max-w-none lg:h-full lg:rounded-none lg:border-l lg:border-t-0 lg:border-r-0 lg:border-b-0 lg:border-[rgba(212,168,83,0.25)]')
    // Collapse button tooltip indicates collapsing master panel
    expect(content).toContain("isWorkspace ? T(lang, '收起大師面板', 'Collapse Master panel')")
  })

  it('DivinationPage should adapt cards to 2 columns and hide bottom dock when expanded', () => {
    const pagePath = path.resolve(__dirname, '../../../app/divination/page.tsx')
    const content = fs.readFileSync(pagePath, 'utf-8')

    // Checks shape from useMasterChat
    expect(content).toContain('useMasterChat')
    expect(content).toContain("isExpanded = shape === 'expanded'")
    // Cards grid toggles: 2 columns when expanded vs 3 columns on desktop when collapsed
    expect(content).toContain("isExpanded ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3'")
    // MasterEntryCard dock is hidden when expanded
    expect(content).toContain('!isExpanded &&')
    expect(content).toContain('<MasterEntryCard')
  })

  it('Footer renders inside MainContent left pane so it remains visible during desktop split-screen across /divination, forms, and readings', () => {
    const footerPath = path.resolve(__dirname, '../../Footer.tsx')
    const mainContentPath = path.resolve(__dirname, '../../MainContent.tsx')
    const layoutPath = path.resolve(__dirname, '../../../app/layout.tsx')
    const footerSrc = fs.readFileSync(footerPath, 'utf-8')
    const mainSrc = fs.readFileSync(mainContentPath, 'utf-8')
    const layoutSrc = fs.readFileSync(layoutPath, 'utf-8')

    // Footer mounts directly inside MainContent's flex column (and not duplicated in RootLayout)
    expect(mainSrc).toContain('<Footer />')
    expect(layoutSrc).not.toContain('<Footer />')
    // Never hides Footer on lg+ split-screen, and displays it on /divination whenever Master is expanded
    expect(footerSrc).not.toContain('lg:hidden')
    expect(footerSrc).toContain("pathname === '/divination' && shape !== 'expanded'")
    expect(footerSrc).toContain('transition-all duration-300 ease-out')
  })

  it('InContextMasterPrompt should dispatch immediate sends when user asks a suggested reading question', () => {
    const promptPath = path.resolve(__dirname, '../../reading/InContextMasterPrompt.tsx')
    const content = fs.readFileSync(promptPath, 'utf-8')

    expect(content).toContain('sendMessage(promptText, { immediate: true })')
  })

  it('MainContent isolates left scroll container on desktop and locks root window scroll to prevent right edge clash', () => {
    const mainContentPath = path.resolve(__dirname, '../../MainContent.tsx')
    const content = fs.readFileSync(mainContentPath, 'utf-8')

    // Root scrollbar lock
    expect(content).toContain("document.documentElement.classList.add('workspace-docked')")
    expect(content).toContain("document.body.classList.add('workspace-docked')")

    // Left pane independent scroll height & custom scrollbar without artificial lg:pb-12 overflow
    expect(content).toContain('lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:overflow-x-hidden lg:mt-16 lg:pt-0')
    expect(content).not.toContain('lg:pb-12')
    expect(content).toContain('custom-scrollbar')

    // /divination relaxes min-h when expanded so flex-1 fits sub-pixel height without phantom scrollbar
    const divinationPath = path.resolve(__dirname, '../../../app/divination/page.tsx')
    expect(fs.readFileSync(divinationPath, 'utf-8')).toContain("isExpanded ? 'lg:min-h-0' : 'overflow-y-auto'")

    // Global CSS rule for workspace-docked root lock
    const cssPath = path.resolve(__dirname, '../../../app/globals.css')
    const cssContent = fs.readFileSync(cssPath, 'utf-8')
    expect(cssContent).toContain('html.workspace-docked')
    expect(cssContent).toContain('overflow: hidden !important;')
    expect(cssContent).toContain('scrollbar-gutter: auto !important;')
  })
})
