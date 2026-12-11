import { Link } from "react-router-dom";
import {
  ArrowRight, HeartHandshake, Utensils, Truck,
  Users, Leaf, Recycle, HandHeart
} from "lucide-react";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow"><Leaf size={16} /> TOGETHER AGAINST FOOD WASTE</div>
          <h1>Good Food.<br /><span>Greater Good.</span></h1>
          <p className="hero-text">
            Every meal deserves a purpose. FoodBridge connects restaurants,
            businesses and food donors with NGOs to make sure surplus food
            reaches the people who need it.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="primary-button">
              Join FoodBridge <ArrowRight size={18} />
            </Link>
            <a href="#how-it-works" className="secondary-button">Explore how it works</a>
          </div>
          <div className="hero-note">
            <HeartHandshake size={19} />
            <span>Reducing food waste. Supporting communities.</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="food-card">
            <div className="food-emoji">🥗</div>
            <div className="food-card-text">
              <span>SHARE MORE, WASTE LESS</span>
              <h3>Fresh food, new beginnings.</h3>
              <p>One donation can make a difference.</p>
            </div>
            <div className="food-card-icon"><HeartHandshake size={24} /></div>
          </div>
          <div className="floating-badge"><Leaf size={17} /> Food with a purpose</div>
        </div>
      </section>

      <section className="impact-strip">
        <div><strong>01</strong><span>Donate surplus food</span></div>
        <div><strong>02</strong><span>Connect with NGOs</span></div>
        <div><strong>03</strong><span>Deliver meals to communities</span></div>
      </section>

      <section className="section" id="about">
        <div className="section-heading">
          <span className="eyebrow">WHY FOODBRIDGE?</span>
          <h2>Turning surplus into <span>something meaningful.</span></h2>
          <p>Good food should feed people, not fill landfills. We make food redistribution simpler and more organised.</p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <div className="feature-icon green"><Utensils /></div>
            <h3>Reduce Food Waste</h3>
            <p>Give surplus food a second chance instead of letting it go to waste.</p>
          </article>
          <article className="feature-card">
            <div className="feature-icon orange"><Users /></div>
            <h3>Support Communities</h3>
            <p>Help NGOs connect with available food donations in their area.</p>
          </article>
          <article className="feature-card">
            <div className="feature-icon green"><Recycle /></div>
            <h3>Create Real Impact</h3>
            <p>Encourage responsible food sharing and build a more sustainable future.</p>
          </article>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="section-heading">
          <span className="eyebrow">SIMPLE. CONNECTED. IMPACTFUL.</span>
          <h2>How FoodBridge works</h2>
          <p>Three simple steps bring surplus food closer to someone who needs it.</p>
        </div>

        <div className="steps-grid">
          <article className="step-card">
            <div className="step-number">01</div>
            <HeartHandshake size={30} />
            <h3>Donors list food</h3>
            <p>Restaurants, hotels and event organisers share details about their available surplus food.</p>
          </article>
          <article className="step-card">
            <div className="step-number">02</div>
            <Users size={30} />
            <h3>NGOs discover</h3>
            <p>Registered NGOs can view available donations and request food that meets their needs.</p>
          </article>
          <article className="step-card">
            <div className="step-number">03</div>
            <Truck size={30} />
            <h3>Food gets collected</h3>
            <p>Donors and NGOs coordinate collection so suitable food can reach communities.</p>
          </article>
        </div>
      </section>

      <section className="join-section">
        <div className="join-icon"><HandHeart size={34} /></div>
        <span className="eyebrow">BE PART OF THE CHANGE</span>
        <h2>Let's make every meal count.</h2>
        <p>Whether you have food to donate or people to feed, there's a place for you here.</p>
        <Link to="/register" className="primary-button">
          Get Started Today <ArrowRight size={18} />
        </Link>
      </section>
    </>
  );
}
