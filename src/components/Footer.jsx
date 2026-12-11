import { Link } from "react-router-dom";
import { Leaf, Heart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div>
        <Link to="/" className="footer-logo">
          <Leaf size={22} /> FoodBridge
        </Link>
        <p>Connecting surplus food with people who need it.</p>
      </div>
      <div className="footer-bottom">
        Made with <Heart size={15} /> for a better tomorrow.
        <span>© 2026 FoodBridge</span>
      </div>
    </footer>
  );
}
