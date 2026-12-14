import YinYangIcon from '@/components/YinYangIcon'

/**
 * Unified global route-level loading.tsx — server component (no client hooks).
 * Visually continuous with client-side `<MysticalLoader variant="page" />`:
 * serene slow-rotating YinYangIcon, zero floating blur orbs, restrained copy.
 */
export default function GlobalLoading() {
  return (
    <div className="flex-1 flex items-center justify-center py-16 px-4" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div
          className="animate-spin"
          style={{ animationDuration: '8s' }}
          aria-hidden="true"
        >
          <YinYangIcon
            size={36}
            className="drop-shadow-[0_2px_8px_rgba(45,31,14,0.12)] dark:drop-shadow-[0_0_15px_rgba(212,168,83,0.45)]"
          />
        </div>
        <p className="text-gold-dark dark:text-gold/70 font-serif text-xs tracking-wider">
          載入中 · Loading
        </p>
      </div>
    </div>
  )
}
