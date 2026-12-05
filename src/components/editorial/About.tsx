import { about, site } from '../../content/site'
import { MaskLines, MaskWord, Reveal } from '../Reveal'

export function About() {
  return (
    <section className="edit edit--paper" id="about" data-theme="light">
      <div className="page">
        <div className="rules" aria-hidden="true" />

        <Reveal className="about__meta">
          <span className="tag">{about.label}</span>
          <div className="about__metaRow">
            {about.meta.map((m) => (
              <div className="about__metaItem" key={m.k}>
                <span className="tag about__metaK">{m.k}</span>
                <span className="about__metaV">{m.v}</span>
              </div>
            ))}
          </div>
        </Reveal>

        <MaskWord word={about.display} className="about__name t-display" delay={0.05} />

        <div className="about__cols">
          <div className="about__col about__col--lead">
            {about.paragraphs.map((p, i) => (
              <Reveal key={i} delay={0.05 * i}>
                <p className="t-body about__p">{p}</p>
              </Reveal>
            ))}
          </div>

          <div className="about__col about__col--skills">
            {about.skills.map((group, i) => (
              <Reveal key={group.group} delay={0.04 * i} className="about__skillGroup">
                <span className="tag about__skillTitle">{group.group}</span>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="about__blocks">
          {about.skillHighlights.map((h, i) => (
            <Reveal key={h.title} delay={0.06 * i} className={`about__block about__block--${i}`}>
              <span className="tag">{h.title}</span>
              <p className="t-body">{h.desc}</p>
            </Reveal>
          ))}
        </div>

        <div className="about__sign">
          <MaskLines lines={[site.name]} className="t-mtitle about__signName" />
          <span className="tag">{site.role}</span>
        </div>
      </div>
    </section>
  )
}
