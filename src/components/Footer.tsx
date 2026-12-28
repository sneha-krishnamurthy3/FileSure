interface FooterProps {
  onLoadClick: () => void;
}

export function Footer({ onLoadClick }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <p className="footer-mark">FileSure · Company Stories</p>
          <p className="footer-note">
            A concept story reader built for the FileSure take-home project. It turns a filing pack into plain
            English, shows its working, and never edits the source file.
          </p>
        </div>
        <div className="footer-meta">
          <p>
            <strong>Illustrative data.</strong> Company names, CINs, SRNs and figures in the built-in demo and
            samples are invented. Nothing here is financial, legal or tax advice, and it is not a verification of
            any MCA record.
          </p>
          <p>
            <strong>Your file stays yours.</strong> Files you load are read inside this browser tab and are never
            uploaded to a server. Built with React, TypeScript and a small, tested rules engine.
          </p>
          <button type="button" className="footer-link" onClick={onLoadClick}>
            Load a different filing pack
          </button>
        </div>
      </div>
      <div className="container footer-base">
        <span>FileSure is a product of FileSure India Private Limited.</span>
        <span>Independent take-home concept · not an official FileSure page.</span>
      </div>
    </footer>
  );
}
