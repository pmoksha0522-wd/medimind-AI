import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarCheck,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  Menu,
  PhoneCallIcon,
  Pill,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  UserPlus,
  X,
} from "lucide-react";
import CausticsBackground from "../components/ui/kokonut-caustics-background";
import "../styles/landing.css";

const SERVICES = [
  {
    title: "Doctor Search",
    description:
      "Discover verified specialists and primary care doctors filtered by specialty, experience, and availability.",
    icon: Search,
    accent: "cyan",
  },
  {
    title: "Online Appointment Booking",
    description:
      "Schedule and manage consultations digitally with instant status updates and clear visit timelines.",
    icon: CalendarCheck,
    accent: "teal",
  },
  {
    title: "Health Analytics",
    description:
      "Visualize vitals, weight, glucose, and wellness progress through clean, easy-to-read trend charts.",
    icon: ChartNoAxesCombined,
    accent: "blue",
  },
  {
    title: "Medical Reports Management",
    description:
      "Keep lab results, prescriptions, and diagnostic summaries organized in one centralized repository.",
    icon: FileText,
    accent: "cyan",
  },
  {
    title: "Medicine Reminders",
    description:
      "Set dependable daily schedules for prescribed medications so you never miss an important dose.",
    icon: Pill,
    accent: "teal",
  },
  {
    title: "Health Notifications",
    description:
      "Receive timely alerts for upcoming visits, uploaded reports, and personalized care milestones.",
    icon: Bell,
    accent: "blue",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Create Your Account",
    description:
      "Register in seconds with secure authentication and personalize your patient or care profile.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "Connect With Healthcare Services",
    description:
      "Search for doctors, request appointments, check symptoms, and organize your medical reports.",
    icon: Stethoscope,
  },
  {
    step: "03",
    title: "Manage Your Health",
    description:
      "Track health analytics, follow daily medicine reminders, and stay updated with smart notifications.",
    icon: Activity,
  },
];

const WHY_CHOOSE = [
  {
    title: "Easy appointment management",
    description:
      "Request, review, and coordinate visits with specialists without phone queues or paperwork.",
    icon: CalendarCheck,
  },
  {
    title: "Centralized medical records",
    description:
      "Access your health history, symptom logs, and reports together whenever you or your doctor need them.",
    icon: FileText,
  },
  {
    title: "Secure user authentication",
    description:
      "Protected account access keeps personal health information private and dedicated to your profile.",
    icon: Lock,
  },
  {
    title: "Responsive user experience",
    description:
      "Designed for smooth, fast navigation across desktop, tablet, and mobile devices.",
    icon: Smartphone,
  },
  {
    title: "Convenient health reminders",
    description:
      "Stay consistent with prescribed medicines and follow-up schedules using clear daily alerts.",
    icon: Clock,
  },
];

export default function Landing() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setPrivacyOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const scrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <div className="mm-landing" id="home">
      {/* Sticky Healthcare Navigation Bar */}
      <header
        className={`mm-navbar ${scrolled ? "mm-navbar-scrolled" : ""}`}
      >
        <div className="mm-container mm-navbar-inner">
          <button
            type="button"
            className="mm-logo"
            onClick={() => scrollToSection("home")}
            aria-label="MediMind AI Home"
          >
            <span className="mm-logo-icon">
              <HeartPulse size={22} />
            </span>
            <span className="mm-logo-text">
              MediMind<span> AI</span>
            </span>
          </button>

          <nav className="mm-nav-links" aria-label="Primary Navigation">
            <button
              type="button"
              className="mm-nav-link"
              onClick={() => scrollToSection("home")}
            >
              Home
            </button>
            <button
              type="button"
              className="mm-nav-link"
              onClick={() => scrollToSection("about")}
            >
              About
            </button>
            <button
              type="button"
              className="mm-nav-link"
              onClick={() => scrollToSection("services")}
            >
              Services
            </button>
            <button
              type="button"
              className="mm-nav-link"
              onClick={() => scrollToSection("contact")}
            >
              Contact
            </button>
          </nav>

          <div className="mm-nav-actions">
            <Link to="/login" className="mm-btn mm-btn-primary">
              Login
            </Link>
            <Link to="/signup" className="mm-btn mm-btn-primary">
              Sign Up
            </Link>
          </div>

          <button
            type="button"
            className="mm-hamburger"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="mm-mobile-menu" role="region" aria-label="Mobile Navigation">
            <button
              type="button"
              className="mm-mobile-link"
              onClick={() => scrollToSection("home")}
            >
              Home
            </button>
            <button
              type="button"
              className="mm-mobile-link"
              onClick={() => scrollToSection("about")}
            >
              About
            </button>
            <button
              type="button"
              className="mm-mobile-link"
              onClick={() => scrollToSection("services")}
            >
              Services
            </button>
            <button
              type="button"
              className="mm-mobile-link"
              onClick={() => scrollToSection("contact")}
            >
              Contact
            </button>
            <div className="mm-mobile-auth">
              <Link
                to="/login"
                className="mm-btn mm-btn-outline mm-btn-full"
                onClick={() => setMobileMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="mm-btn mm-btn-primary mm-btn-full"
                onClick={() => setMobileMenuOpen(false)}
              >
                Sign Up
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero Section with Kokonut Caustics Background */}
        <section className="mm-hero-section">
          <CausticsBackground
            title="Your Health, Our Intelligence."
            waterColor="#061932"
            lightColor="#1cb5b2"
            className="mm-hero-caustics"
            contentClassName="mm-hero-content"
          >
            <div className="mm-hero-badge" data-shadow="box">
              <Sparkles size={15} />
              <span>MediMind AI · Smart Healthcare Platform</span>
            </div>
            <p className="mm-hero-subheading">
              Experience smarter healthcare with digital appointments, health
              analytics, medical reports, and personalized healthcare management
              — all in one platform.
            </p>
            <div className="mm-hero-ctas">
              <Link to="/signup" className="mm-btn mm-btn-hero-primary" data-shadow="box">
                Get Started <ArrowRight size={17} />
              </Link>
              <button type="button" className="mm-btn mm-btn-hero-secondary" onClick={() => scrollToSection("services")}>
                Explore Services
              </button>
            </div>
            <div className="mm-hero-trust">
              <ShieldCheck size={16} />
              <span>Smarter Healthcare. Better Decisions. Healthier Lives.</span>
            </div>
          </CausticsBackground>
        </section>

        {/* About MediMind AI */}
        <section id="about" className="mm-section mm-about-section">
          <div className="mm-container mm-about-grid">
            <div className="mm-about-text">
              <span className="mm-section-eyebrow">ABOUT MEDIMIND AI</span>
              <h2 className="mm-section-title">
                Connected digital healthcare designed around clarity and care.
              </h2>
              <p className="mm-section-lead">
                MediMind AI brings patients and healthcare workflows together in
                one unified platform. Instead of juggling scattered papers,
                missed medication schedules, and phone-only bookings, you can
                coordinate every aspect of your health digitally.
              </p>
              <p className="mm-about-body">
                From searching for specialists and booking online appointments to
                storing medical reports, tracking vital analytics, and receiving
                medicine reminders, MediMind AI empowers more informed decisions
                every day.
              </p>
            </div>

            <div className="mm-about-highlights">
              <div className="mm-highlight-card">
                <div className="mm-highlight-icon">
                  <HeartPulse size={22} />
                </div>
                <div>
                  <h3>Unified Patient Hub</h3>
                  <p>
                    Manage appointments, symptoms, reports, and daily wellness
                    reminders from a single clean dashboard.
                  </p>
                </div>
              </div>

              <div className="mm-highlight-card">
                <div className="mm-highlight-icon">
                  <ChartNoAxesCombined size={22} />
                </div>
                <div>
                  <h3>Actionable Health Trends</h3>
                  <p>
                    Monitor key measurements and health history clearly so every
                    consultation starts with better context.
                  </p>
                </div>
              </div>

              <div className="mm-highlight-card">
                <div className="mm-highlight-icon">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h3>Patient & Doctor Ready</h3>
                  <p>
                    Built with role-aware access and secure authentication to
                    keep healthcare records organized and protected.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Our Services */}
        <section id="services" className="mm-section mm-services-section">
          <div className="mm-container">
            <div className="mm-section-header">
              <span className="mm-section-eyebrow">OUR SERVICES</span>
              <h2 className="mm-section-title">
                Intelligent tools for every step of your care journey
              </h2>
              <p className="mm-section-lead">
                Everything you need to connect with doctors, organize records,
                and stay consistent with your health goals.
              </p>
            </div>

            <div className="mm-services-grid">
              {SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <article className="mm-service-card" key={service.title}>
                    <div
                      className={`mm-service-icon mm-icon-${service.accent}`}
                    >
                      <Icon size={24} />
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mm-section mm-steps-section">
          <div className="mm-container">
            <div className="mm-section-header">
              <span className="mm-section-eyebrow">HOW IT WORKS</span>
              <h2 className="mm-section-title">
                Three simple steps to smarter health management
              </h2>
              <p className="mm-section-lead">
                Get started in minutes with an intuitive workflow built for
                everyday wellness.
              </p>
            </div>

            <div className="mm-steps-grid">
              {STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div className="mm-step-card" key={item.step}>
                    <div className="mm-step-top">
                      <span className="mm-step-number">{item.step}</span>
                      <div className="mm-step-icon">
                        <Icon size={22} />
                      </div>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why Choose MediMind AI? */}
        <section id="why-choose-us" className="mm-section mm-why-section">
          <div className="mm-container mm-why-layout">
            <div className="mm-why-intro">
              <span className="mm-section-eyebrow">WHY CHOOSE MEDIMIND AI?</span>
              <h2 className="mm-section-title">
                Built for reliability, clarity, and peace of mind.
              </h2>
              <p className="mm-section-lead">
                Modern healthcare software should reduce friction, safeguard
                your records, and adapt smoothly to how you manage care.
              </p>
              <Link to="/signup" className="mm-btn mm-btn-primary mm-why-btn">
                Create Free Account
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mm-why-list">
              {WHY_CHOOSE.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div className="mm-why-item" key={feature.title}>
                    <div className="mm-why-item-icon">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3>
                        <CheckCircle2
                          size={16}
                          className="mm-why-check"
                          aria-hidden="true"
                        />
                        {feature.title}
                      </h3>
                      <p>{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Call To Action */}
        <section className="mm-section mm-cta-section">
          <div className="mm-container">
            <div className="mm-cta-card">
              <div className="mm-cta-glow" aria-hidden="true" />
              <span className="mm-section-eyebrow mm-eyebrow-light">
                START YOUR JOURNEY
              </span>
              <h2>Take Control of Your Health Today.</h2>
              <p>
                Join MediMind AI to manage appointments, medical reports,
                health analytics, and daily reminders in one secure platform.
              </p>
              <div className="mm-cta-actions">
                <Link to="/signup" className="mm-btn mm-btn-hero-primary">
                  Get Started
                  <ArrowRight size={17} />
                </Link>
                <Link to="/login" className="mm-btn mm-btn-hero-secondary">
                  Sign In to Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer & Contact */}
      <section className="mm-footer-highlights" aria-label="MediMind AI services">
        <div className="mm-container">
          <div className="mm-footer-highlights-heading">
            <span className="mm-section-eyebrow">CARE, MADE EASIER</span>
            <h2>Helpful tools for your health journey</h2>
          </div>
          <div className="mm-footer-highlights-window">
            <div className="mm-footer-highlights-track">
              {[0, 1].flatMap((copy) => [
                { icon: CalendarCheck, title: "Book an Appointment", detail: "Request a visit with a doctor", accent: "cyan" },
                { icon: Search, title: "Find a Doctor", detail: "Explore care options", accent: "teal" },
                { icon: FileText, title: "Medical Reports", detail: "Keep your health records together", accent: "blue" },
                { icon: Pill, title: "Medicine Reminders", detail: "Stay on track with your routine", accent: "violet" },
                { icon: ChartNoAxesCombined, title: "Health Analytics", detail: "Follow your health progress", accent: "rose" },
              ].map(({ icon: Icon, title, detail, accent }) => (
                <article className={`mm-footer-feature-card mm-feature-${accent}`} key={`${copy}-${title}`} aria-hidden={copy === 1}>
                  <span className="mm-footer-feature-icon"><Icon size={22} /></span>
                  <span className="mm-footer-feature-copy"><strong>{title}</strong><small>{detail}</small></span>
                  <ArrowRight className="mm-footer-feature-arrow" size={17} aria-hidden="true" />
                </article>
              )))}
            </div>
          </div>
        </div>
      </section>
      <footer id="contact" className="mm-footer">
        <div className="mm-container mm-footer-grid">
          <div className="mm-footer-brand">
            <button
              type="button"
              className="mm-logo"
              onClick={() => scrollToSection("home")}
            >
              <span className="mm-logo-icon">
                <HeartPulse size={22} />
              </span>
              <span className="mm-logo-text">
                MediMind<span> AI</span>
              </span>
            </button>
            <p>
              Smart Healthcare & Disease Prediction Platform helping patients
              and care teams make better, data-informed decisions.
            </p>
          </div>

          <div className="mm-footer-col">
            <h4>Navigation</h4>
            <ul>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection("about")}
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection("services")}
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection("how-it-works")}
                >
                  How It Works
                </button>
              </li>
            </ul>
          </div>

          <div className="mm-footer-col">
            <h4>Platform</h4>
            <ul>
              <li>
                <Link to="/login">Login</Link>
              </li>
              <li>
                <Link to="/signup">Sign Up</Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(true)}
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>

          <div className="mm-footer-col">
            <h4>Contact</h4>
            <ul className="mm-contact-list">
              <li>
                <Mail size={15} />
                <a href="mailto:moksha@medimind.ai">moksha@medimind.ai</a>
              </li>
              <li>
                <MapPin size={15} />
                <span>Digital Care Center · 24/7 Platform Support</span>
              </li>
              <li>
                <PhoneCallIcon size={15} />
                  <span>+91 94288 83012</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mm-container mm-footer-bottom">
          <p>© {new Date().getFullYear()} MediMind AI. All rights reserved.</p>
          <button
            type="button"
            className="mm-footer-policy-link"
            onClick={() => setPrivacyOpen(true)}
          >
            Privacy Policy
          </button>
        </div>
      </footer>

      {/* Privacy Policy Dialog */}
      {privacyOpen && (
        <div
          className="mm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="mm-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mm-modal-header">
              <h3 id="privacy-modal-title">MediMind AI Privacy Policy</h3>
              <button
                type="button"
                className="mm-modal-close"
                aria-label="Close Privacy Policy"
                onClick={() => setPrivacyOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="mm-modal-body">
              <p>
                MediMind AI respects your privacy and safeguards your account
                and personal health records with authenticated access controls.
              </p>
              <p>
                Information you record—such as appointments, medical reports,
                symptom logs, and medicine reminders—is used strictly to deliver
                your healthcare management experience within the platform.
              </p>
              <p>
                For questions regarding data handling or account support,
                contact{" "}
                <a href="mailto:moksha@medimind.ai">moksha@medimind.ai</a>.
              </p>
            </div>
            <div className="mm-modal-footer">
              <button
                type="button"
                className="mm-btn mm-btn-primary"
                onClick={() => setPrivacyOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
