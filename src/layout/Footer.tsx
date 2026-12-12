const COMPANY_SITE = 'https://mikalaboratories.com'

const LINKS: [label: string, path: string][] = [
  ['Services', '/services'],
  ['Use cases', '/use-cases'],
  ['Vision', '/vision'],
  ['About', '/about'],
  ['Contact', '/contact'],
  ['Terms', '/terms'],
  ['Privacy', '/privacy'],
]

/** The company's legal lines and links, as on the company site's footer. */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <span>
          <b>MIKA LABS ΜΟΝΟΠΡΟΣΩΠΗ Ι.Κ.Ε.</b> · MIKA LABS SINGLE MEMBER P.C.
        </span>
        <span>Γ.Ε.ΜΗ. 196695102000 · Α.Φ.Μ. 803427107 · Δ.Ο.Υ. ΚΕΦΟΔΕ Αττικής</span>
        <span className="foot-links">
          {LINKS.map(([label, path]) => (
            <a key={path} href={COMPANY_SITE + path}>
              {label}
            </a>
          ))}
        </span>
      </div>
    </footer>
  )
}
