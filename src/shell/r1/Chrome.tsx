import Link from "next/link";
import type { ReactNode } from "react";
import { product } from "../../../config/product";
import { BrowseMenu } from "./BrowseMenu";
import { LanguageToggle } from "./LanguageToggle";
import { PrimaryAction, type ActionLink } from "./PrimaryAction";
import { ProfileMenu } from "./ProfileMenu";
import { BackLabel, RowActionLink, UiText } from "./uiText";
import styles from "./r1.module.css";

/**
 * Top bar (R1 redesign §8): the mark and the product name (both from config), an optional quiet
 * "back" link, Browse (search and the course map, on every page), the `EN | عربي` language control
 * (ADR-0011) and the profile button. No breadcrumb trail here; the location line says where you are.
 */
export function TopBar({ back }: { back?: ActionLink }) {
  return (
    <header className={styles.bar}>
      <div className={styles.barInner}>
        <Link href="/" className={styles.brandLink} aria-label={`${product.name} home`}>
          {/* the lockup (light theme, from 640 px) or the icon mark beside the text name (phones, dark theme): CSS picks one (#591) */}
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, sized lossless WebP, no optimisation wanted */}
          <img src={product.brand.logo.lockup} srcSet={`${product.brand.logo.lockup2x} 2x`} alt="" width={144} height={48} className={styles.lockup} />
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, sized lossless WebP, no optimisation wanted */}
          <img src={product.brand.logo.icon} srcSet={`${product.brand.logo.icon2x} 2x`} alt="" width={31} height={28} className={styles.mark} />
          <span className={styles.brandName}>{product.name}</span>
        </Link>
        {back && (
          <Link href={back.href} className={styles.back} data-back>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.utilIcon}>
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            {/* the clipped text element carries dir from the language (#705), so an ellipsis ends Arabic text */}
            <BackLabel link={back} />
          </Link>
        )}
        <span className={styles.spacer} />
        {/* the way to any topic from any page: search and the whole course map */}
        <BrowseMenu />
        <LanguageToggle />
        <ProfileMenu />
      </div>
    </header>
  );
}

/**
 * Footer facts line (R1 redesign §8). The demo notice is a small amber dot with text, not a badge;
 * it shows whenever the content on the page is not instructor-approved.
 */
export function Footer({ demo }: { demo: boolean }) {
  return (
    <footer className={styles.foot}>
      {demo && (
        <span className={styles.demoDot}>
          <UiText k="ui.foot.demo" />
        </span>
      )}
      <span>
        <UiText k="ui.foot.optional" />
      </span>
      <span>
        <UiText k="ui.foot.local" />
      </span>
    </footer>
  );
}

export interface TopicRowProps {
  title: string;
  /** Makes the title a quiet text link to the topic page. */
  href?: string;
  /** One line under the title, e.g. "Decimal → Binary → Octal → Hex". */
  route?: string;
  /** Status or effort line, e.g. "2 of 4 challenges done" or "3 short challenges · about 6 min"; a `<LineText>` for the Arabic layer (#710). */
  status?: ReactNode;
  /** Muted, normal weight for an effort cue; the default (semibold) is for progress. */
  statusMuted?: boolean;
  /** True for a finished topic: the status gets a check mark as well as its text. */
  completed?: boolean;
  /** Small visual on the left (a `PreviewBoard size="sm"`, a gate glyph…); hidden on phones. */
  visual?: ReactNode;
  /** Keep the visual column even when this row has no visual, so titles line up down the list. */
  reserveVisual?: boolean;
  action: ActionLink;
  /** Filled button for the next topic to do; quiet text action for the rest. */
  emphasis?: "primary" | "quiet";
  /** The practices behind the topic's title, in order (epic #670, QW5); on phones the first two and "+N more". */
  practices?: string[];
  /** Caption over the filled button (QW7). */
  caption?: ReactNode;
}

/** How many practice titles a row shows at full width; phones show two (CSS). */
const ROW_PRACTICES = 4;

/**
 * One topic on the course page: a plain surface with a visual, the title and route, a status
 * line and one button. The whole row is the click target: the button's link is stretched over it.
 */
export function TopicRow({ title, href, route, status, statusMuted = false, completed = false, visual, reserveVisual = false, action, emphasis = "quiet", practices, caption }: TopicRowProps) {
  return (
    <li className={styles.topicRow}>
      {(visual || reserveVisual) && (
        <div className={styles.topicVisual} aria-hidden={visual ? undefined : true}>
          {visual}
        </div>
      )}
      <div className={styles.topicText}>
        <h3 className={styles.topicTitle}>
          {href ? (
            <Link href={href} className={styles.titleLink}>
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {route && <p className={styles.topicRoute}>{route}</p>}
        {practices && practices.length > 1 && (
          <p className={styles.topicPractices} data-practices={practices.length}>
            {practices.slice(0, ROW_PRACTICES).map((p, i) => (
              <span key={p} className={styles.topicPractice} data-index={i}>
                {i > 0 && <span aria-hidden="true"> · </span>}
                {p}
              </span>
            ))}
            {practices.length > 2 && (
              <span className={styles.moreNarrow}>
                <span aria-hidden="true"> · </span>
                <UiText k="ui.row.more" vars={{ n: practices.length - 2 }} />
              </span>
            )}
            {practices.length > ROW_PRACTICES && (
              <span className={styles.moreWide}>
                <span aria-hidden="true"> · </span>
                <UiText k="ui.row.more" vars={{ n: practices.length - ROW_PRACTICES }} />
              </span>
            )}
          </p>
        )}
        {status && (
          <p className={`${styles.topicStatus} ${completed ? styles.topicDone : statusMuted ? styles.statusMuted : ""}`}>
            {completed && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.check}>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
            {status}
          </p>
        )}
      </div>
      <div className={styles.topicAction}>
        {emphasis === "primary" ? (
          <PrimaryAction primary={action} size="row" caption={caption} />
        ) : (
          <RowActionLink link={action} title={title} className={`${styles.quiet} ${styles.rowLink}`} verb />
        )}
      </div>
    </li>
  );
}
