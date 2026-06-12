import logoLight from '../assets/logo.png' // navy text — for light surfaces
import logoDark from '../assets/logo2.png' // white text — for dark/navy surfaces

/**
 * Transform Academy brand mark. `variant="dark"` renders the white-text logo
 * built for navy backgrounds (sidebar, login hero); `variant="light"` renders
 * the navy-text logo for light surfaces.
 */
export function Logo({
  height = 40,
  variant = 'light',
  className = '',
}: {
  height?: number
  variant?: 'light' | 'dark'
  className?: string
}) {
  return (
    <img
      className={`logo-img ${className}`}
      src={variant === 'dark' ? logoDark : logoLight}
      style={{ height }}
      alt="Transform Academy"
    />
  )
}
