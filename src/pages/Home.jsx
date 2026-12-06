

import { Link } from "react-router-dom";
import { useState } from "react";

import ThemeToggle from "../components/ThemeToggle";

import logo from "../assets/little-voices-logo.png";
import heroImg from "../assets/hero-img.jpg";
import childImage from "../assets/child.webp";
import parentImage from "../assets/parent.webp";
import therapistImage from "../assets/therapist.webp";

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <nav className="navbar">
        <img src={logo} alt="Little Voices" className="logo" />

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <div className={`nav-menu ${menuOpen ? "open" : ""}`}>
          <ul>
            <li>
              <a href="#home" onClick={() => setMenuOpen(false)}>
                Home
              </a>
            </li>
            <li>
              <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
                How It Works
              </a>
            </li>
            <li>
              <a href="#our-spaces" onClick={() => setMenuOpen(false)}>
                Our Spaces
              </a>
            </li>
            <li>
              <a href="#about" onClick={() => setMenuOpen(false)}>
                About
              </a>
            </li>
          </ul>

          <div className="nav-buttons">
            <ThemeToggle />
            <Link to="/login">Login</Link>
            <Link to="/register">Get Started</Link>
          </div>
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <h1>Every little voice has a BIG story!</h1>
          <p>
            A magical space where children can play, practise
            their speech and celebrate every little achievement.
          </p>
          <Link to="/register" className="hero-btn">
            Let's Get Started!
          </Link>
        </div>

        <div className="hero-image">
          <img
            src={heroImg}
            alt="A speech therapist spending time with a child"
          />
        </div>
      </section>

      <section className="how-it-works" id="how-it-works">
        <div className="section-heading">
          <p>HOW IT WORKS</p>
          <h2>Little steps, big progress!</h2>
          <p>
            A little support goes a long way. Here's how we work together.
          </p>
        </div>

        <div className="steps-container">
          <div className="step-card">
            <h2>01</h2>
            <h3>Get Started</h3>
            <p>
              Create an account and connect with your therapist.
            </p>
          </div>

          <div className="step-card">
            <h2>02</h2>
            <h3>Practice & Play</h3>
            <p>
              Enjoy activities and exercises designed for each child.
            </p>
          </div>

          <div className="step-card">
            <h2>03</h2>
            <h3>Track Progress</h3>
            <p>
              Celebrate milestones and follow every achievement.
            </p>
          </div>
        </div>
      </section>

      <section className="our-spaces" id="our-spaces">
        <div className="section-heading">
          <p>OUR SPACES</p>
          <h2>A space for everyone</h2>
          <p>
            Working together to help every little voice grow.
          </p>
        </div>

        <div className="spaces-container">
          <div className="space-card child-card">
            <div className="space-image">
              <img src={childImage} alt="Child's Space" />
            </div>
            <span className="space-label">FOR LITTLE VOICES</span>
            <h3>Child's Space</h3>
            <p>
              A fun place to play, practise speech and
              celebrate every little achievement.
            </p>
            <Link to="/register" className="space-link">
              Explore Space
            </Link>
          </div>

          <div className="space-card parent-card">
            <div className="space-image">
              <img src={parentImage} alt="Parent's Space" />
            </div>
            <span className="space-label">FOR PARENTS</span>
            <h3>Parent's Space</h3>
            <p>
              Follow your child's progress, discover activities
              and stay involved in their journey.
            </p>
            <Link to="/register" className="space-link">
              Explore Space
            </Link>
          </div>

          <div className="space-card therapist-card">
            <div className="space-image">
              <img src={therapistImage} alt="Therapist's Space" />
            </div>
            <span className="space-label">FOR THERAPISTS</span>
            <h3>Therapist's Space</h3>
            <p>
              Manage therapy goals, assign exercises
              and monitor each child's progress.
            </p>
            <Link to="/login" className="space-link">
              Explore Space
            </Link>
          </div>
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="about-content">
          <span className="about-label">OUR STORY</span>
          <h2>More than practice. A journey of little victories.</h2>
          <p>
            Every child's voice deserves to be heard. Little Voices
            was created to make speech therapy support more accessible,
            engaging and connected beyond the therapy room.
          </p>
          <p>
            We bring children, parents and therapists together in one
            supportive space where daily practice, progress and
            achievements become part of every child's journey.
          </p>
          <Link to="/register" className="about-btn">
            Discover Little Voices
          </Link>
        </div>

        <div className="about-highlight">
          <div className="highlight-item">
            <span>01</span>
            <h3>Practice with purpose</h3>
            <p>Fun activities that encourage children to keep learning.</p>
          </div>

          <div className="highlight-item">
            <span>02</span>
            <h3>Grow together</h3>
            <p>Parents and therapists stay connected throughout the journey.</p>
          </div>

          <div className="highlight-item">
            <span>03</span>
            <h3>Celebrate progress</h3>
            <p>Every effort and achievement deserves recognition.</p>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-content">
          <span className="cta-label">YOUR CHILD'S JOURNEY STARTS HERE</span>
          <h2>Little steps today. Big voices tomorrow.</h2>
          <p>
            Every child deserves a space to learn, practise and grow.
            Let's make every little victory count!
          </p>
          <Link to="/register" className="cta-btn">
            Get Started
          </Link>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-content">
          <div className="footer-brand">
            <h2>Little Voices</h2>
            <p>
              Helping little voices grow through practice,
              encouragement and every little victory.
            </p>
          </div>

          <div className="footer-links">
            <h3>Explore</h3>
            <Link to="/">Home</Link>
            <a href="#how-it-works">How It Works</a>
            <a href="#our-spaces">Our Spaces</a>
            <a href="#about">About Us</a>
          </div>

          <div className="footer-links">
            <h3>Get Started</h3>
            <Link to="/login">Login</Link>
            <Link to="/register">Create Account</Link>
          </div>

          <div className="footer-contact">
            <h3>Stay Connected</h3>
            <p>Email: littlevoices@gmail.com</p>
            <p>We're here to support every little step.</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Little Voices. All rights reserved.</p>
          <p>Made with love for every little voice.</p>
        </div>
      </footer>
    </>
  );
}

export default Home;
