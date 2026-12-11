import BrandLogo from './BrandLogo'

const BrandLockup = ({ className = '', logoClassName = 'h-12 w-auto object-contain sm:h-14', textClassName = '' }) => (
  <span className={`inline-flex items-center gap-3 ${className}`.trim()}>
    <BrandLogo className={logoClassName} alt="NextStep AI logo" />
    <span className={`font-[var(--font-heading)] text-lg font-extrabold tracking-tight ${textClassName}`.trim()}>
      <span className="text-[#0878e8]">NextStep</span>{' '}
      <span className="text-[#ff7a2f]">AI</span>
    </span>
  </span>
)

export default BrandLockup
