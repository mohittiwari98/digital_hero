import LeadForm from '../components/LeadForm';

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing__nav">
        <div className="landing__nav-inner">
          <span className="wordmark">LeadDesk <em>Mini</em></span>
          <a className="btn btn--outline btn--sm" href="/admin">
            Admin
          </a>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero__inner">
            <div className="hero__copy">
              <span className="eyebrow">Est. for teams who hate losing leads</span>
              <h1>
                Every inquiry, <br />
                <span className="hero__accent">logged the moment it lands.</span>
              </h1>
              <p className="hero__sub">
                No spreadsheet. No missed email. One slip in, one lead tracked —
                from first message to closed deal.
              </p>
              <ul className="hero__facts">
                <li><span className="mono">01</span> Submit the form below</li>
                <li><span className="mono">02</span> It lands on the desk instantly</li>
                <li><span className="mono">03</span> Your team follows up, tracked by status</li>
              </ul>
            </div>

            <div className="hero__form">
              <LeadForm />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
