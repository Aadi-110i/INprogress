import { contact, site } from '../../content/site'
import { MaskLines, Reveal } from '../Reveal'

export function Contact() {
  return (
    <section className="edit edit--dark contact" id="contact" data-theme="dark">
      <div className="page">
        <Reveal>
          <span className="tag">{contact.label}</span>
        </Reveal>

        <MaskLines lines={[contact.headline]} className="t-display contact__headline" />

        <div className="contact__row">
          <Reveal className="contact__text">
            <p className="t-body">{contact.text}</p>
            <a className="contact__mail" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </Reveal>

          <Reveal delay={0.08} className="contact__links">
            {site.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="contact__link">
                <span>{l.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  )
}
